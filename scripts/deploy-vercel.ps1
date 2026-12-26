# One-step Vercel production deployment helper (Windows PowerShell)
# Prerequisites:
# 1. Add DATABASE_URL, SESSION_SECRET, OTP_SECRET, IP_HASH_SALT, CRON_SECRET in Vercel Project Settings -> Environment Variables
#    (https://vercel.com/anaeem462s-projects/bd-advocate-directory/settings/environment-variables)
# 2. Run this script from PowerShell. It will prompt `vercel login` once if not yet signed in.

$env:PATH = "$env:LOCALAPPDATA\Programs\nodejs;$env:PATH"
Set-Location $PSScriptRoot\..
& "$env:LOCALAPPDATA\Programs\nodejs\npx.cmd" --yes vercel@latest link --project bd-advocate-directory --scope anaeem462s-projects --yes
& "$env:LOCALAPPDATA\Programs\nodejs\npx.cmd" --yes vercel@latest deploy --prod --yes
