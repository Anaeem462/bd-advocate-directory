/**
 * Idempotent daily hearing reminder runner (Asia/Dhaka).
 * Finds OPEN, non-archived cases whose nextDate is tomorrow in Asia/Dhaka,
 * creates in-app Notification records, and optionally sends SMS if the
 * advocate opted in (`smsRemindersEnabled = true`).
 *
 * Run via cron: `npm run reminders:run` or `POST /api/cron/reminders` with CRON_SECRET.
 */
import { prisma } from "../src/lib/db";
import { getSmsProvider } from "../src/lib/sms";
import { formatDateDDMMYYYY, getDhakaOffsetDateISO, isoToUtcDate } from "../src/lib/utils";

export async function runTomorrowReminders(now = new Date()) {
  const tomorrowISO = getDhakaOffsetDateISO(1, undefined);
  void now;
  const targetDate = isoToUtcDate(tomorrowISO);
  const dateBn = formatDateDDMMYYYY(targetDate, "bn", { isDateOnly: true });
  const dateEn = formatDateDDMMYYYY(targetDate, "en", { isDateOnly: true });

  const cases = await prisma.case.findMany({
    where: {
      status: "OPEN",
      archivedAt: null,
      nextDate: targetDate,
    },
    include: {
      court: { select: { nameBn: true, nameEn: true } },
      caseType: { select: { code: true, nameBn: true, nameEn: true } },
      advocate: {
        select: {
          id: true,
          userId: true,
          smsRemindersEnabled: true,
          user: { select: { mobile: true, status: true } },
        },
      },
    },
  });

  const smsProvider = getSmsProvider();
  let inAppCreated = 0;
  let smsSent = 0;
  let smsFailed = 0;

  for (const c of cases) {
    if (c.advocate.user.status === "SUSPENDED") continue;

    // 1. In-app reminder (idempotent via unique constraint on ReminderLog)
    const existingInApp = await prisma.reminderLog.findUnique({
      where: {
        caseId_hearingDate_channel: {
          caseId: c.id,
          hearingDate: targetDate,
          channel: "IN_APP",
        },
      },
    });

    if (!existingInApp) {
      await prisma.$transaction(async (tx) => {
        await tx.notification.create({
          data: {
            userId: c.advocate.userId,
            type: "HEARING_REMINDER",
            titleBn: `আগামীকালের শুনানি: ${c.caseType.code} ${c.caseNumber}/${c.caseYear}`,
            titleEn: `Hearing Tomorrow: ${c.caseType.code} ${c.caseNumber}/${c.caseYear}`,
            bodyBn: `আগামীকাল (${dateBn}) ${c.court.nameBn}-এ ${c.partyOneShortName} বনাম ${c.partyTwoShortName} মামলার শুনানি ধার্য আছে${c.nextStage ? ` (${c.nextStage})` : ""}।`,
            bodyEn: `Hearing scheduled tomorrow (${dateEn}) at ${c.court.nameEn}: ${c.partyOneShortName} vs ${c.partyTwoShortName}${c.nextStage ? ` (${c.nextStage})` : ""}.`,
            linkUrl: `/dashboard/cases/${c.id}`,
          },
        });
        await tx.reminderLog.create({
          data: {
            caseId: c.id,
            hearingDate: targetDate,
            channel: "IN_APP",
            status: "SENT",
          },
        });
      });
      inAppCreated++;
    }

    // 2. Optional SMS reminder
    if (c.advocate.smsRemindersEnabled) {
      const existingSms = await prisma.reminderLog.findUnique({
        where: {
          caseId_hearingDate_channel: {
            caseId: c.id,
            hearingDate: targetDate,
            channel: "SMS",
          },
        },
      });
      if (!existingSms) {
        const msg = `Reminder (${dateEn}): ${c.caseType.code} ${c.caseNumber}/${c.caseYear} at ${c.court.nameEn}${c.nextStage ? ` - ${c.nextStage}` : ""}.`;
        const res = await smsProvider.send(c.advocate.user.mobile, msg);
        await prisma.reminderLog.create({
          data: {
            caseId: c.id,
            hearingDate: targetDate,
            channel: "SMS",
            status: res.ok ? "SENT" : "FAILED",
            providerRef: res.providerRef ?? null,
            errorMsg: res.error ?? null,
          },
        });
        if (res.ok) smsSent++;
        else smsFailed++;
      }
    }
  }

  return { targetDate: tomorrowISO, casesFound: cases.length, inAppCreated, smsSent, smsFailed };
}

if (require.main === module) {
  runTomorrowReminders()
    .then((res) => {
      console.log("[reminders] Done:", res);
    })
    .catch((err) => {
      console.error("[reminders] Failed:", err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
