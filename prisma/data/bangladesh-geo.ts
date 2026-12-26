/**
 * Official administrative geography of Bangladesh: 8 Divisions & 64 Districts.
 * Used by prisma/seed.ts so fresh environments always include the full hierarchy.
 */
export const BANGLADESH_DIVISIONS: Array<{
  slug: string;
  nameBn: string;
  nameEn: string;
  sortOrder: number;
  districts: Array<{ slug: string; nameBn: string; nameEn: string }>;
}> = [
  {
    slug: "dhaka",
    nameBn: "ঢাকা",
    nameEn: "Dhaka",
    sortOrder: 1,
    districts: [
      { slug: "dhaka-district", nameBn: "ঢাকা", nameEn: "Dhaka" },
      { slug: "faridpur-district", nameBn: "ফরিদপুর", nameEn: "Faridpur" },
      { slug: "gazipur-district", nameBn: "গাজীপুর", nameEn: "Gazipur" },
      { slug: "gopalganj-district", nameBn: "গোপালগঞ্জ", nameEn: "Gopalganj" },
      { slug: "kishoreganj-district", nameBn: "কিশোরগঞ্জ", nameEn: "Kishoreganj" },
      { slug: "madaripur-district", nameBn: "মাদারীপুর", nameEn: "Madaripur" },
      { slug: "manikganj-district", nameBn: "মানিকগঞ্জ", nameEn: "Manikganj" },
      { slug: "munshiganj-district", nameBn: "মুন্সীগঞ্জ", nameEn: "Munshiganj" },
      { slug: "narayanganj-district", nameBn: "নারায়ণগঞ্জ", nameEn: "Narayanganj" },
      { slug: "narsingdi-district", nameBn: "নরসিংদী", nameEn: "Narsingdi" },
      { slug: "rajbari-district", nameBn: "রাজবাড়ী", nameEn: "Rajbari" },
      { slug: "shariatpur-district", nameBn: "শরীয়তপুর", nameEn: "Shariatpur" },
      { slug: "tangail-district", nameBn: "টাঙ্গাইল", nameEn: "Tangail" },
    ],
  },
  {
    slug: "chattogram",
    nameBn: "চট্টগ্রাম",
    nameEn: "Chattogram",
    sortOrder: 2,
    districts: [
      { slug: "bandarban-district", nameBn: "বান্দরবান", nameEn: "Bandarban" },
      { slug: "brahmanbaria-district", nameBn: "ব্রাহ্মণবাড়িয়া", nameEn: "Brahmanbaria" },
      { slug: "chandpur-district", nameBn: "চাঁদপুর", nameEn: "Chandpur" },
      { slug: "chattogram-district", nameBn: "চট্টগ্রাম", nameEn: "Chattogram" },
      { slug: "coxs-bazar-district", nameBn: "কক্সবাজার", nameEn: "Cox's Bazar" },
      { slug: "cumilla-district", nameBn: "কুমিল্লা", nameEn: "Cumilla" },
      { slug: "feni-district", nameBn: "ফেনী", nameEn: "Feni" },
      { slug: "khagrachhari-district", nameBn: "খাগড়াছড়ি", nameEn: "Khagrachhari" },
      { slug: "lakshmipur-district", nameBn: "লক্ষ্মীপুর", nameEn: "Lakshmipur" },
      { slug: "noakhali-district", nameBn: "নোয়াখালী", nameEn: "Noakhali" },
      { slug: "rangamati-district", nameBn: "রাঙামাটি", nameEn: "Rangamati" },
    ],
  },
  {
    slug: "rajshahi",
    nameBn: "রাজশাহী",
    nameEn: "Rajshahi",
    sortOrder: 3,
    districts: [
      { slug: "bogura-district", nameBn: "বগুড়া", nameEn: "Bogura" },
      { slug: "chapainawabganj-district", nameBn: "চাঁপাইনবাবগঞ্জ", nameEn: "Chapainawabganj" },
      { slug: "joypurhat-district", nameBn: "জয়পুরহাট", nameEn: "Joypurhat" },
      { slug: "naogaon-district", nameBn: "নওগাঁ", nameEn: "Naogaon" },
      { slug: "natore-district", nameBn: "নাটোর", nameEn: "Natore" },
      { slug: "pabna-district", nameBn: "পাবনা", nameEn: "Pabna" },
      { slug: "rajshahi-district", nameBn: "রাজশাহী", nameEn: "Rajshahi" },
      { slug: "sirajganj-district", nameBn: "সিরাজগঞ্জ", nameEn: "Sirajganj" },
    ],
  },
  {
    slug: "khulna",
    nameBn: "খুলনা",
    nameEn: "Khulna",
    sortOrder: 4,
    districts: [
      { slug: "bagerhat-district", nameBn: "বাগেরহাট", nameEn: "Bagerhat" },
      { slug: "chuadanga-district", nameBn: "চুয়াডাঙ্গা", nameEn: "Chuadanga" },
      { slug: "jashore-district", nameBn: "যশোর", nameEn: "Jashore" },
      { slug: "jhenaidah-district", nameBn: "ঝিনাইদহ", nameEn: "Jhenaidah" },
      { slug: "khulna-district", nameBn: "খুলনা", nameEn: "Khulna" },
      { slug: "kushtia-district", nameBn: "কুষ্টিয়া", nameEn: "Kushtia" },
      { slug: "magura-district", nameBn: "মাগুরা", nameEn: "Magura" },
      { slug: "meherpur-district", nameBn: "মেহেরপুর", nameEn: "Meherpur" },
      { slug: "narail-district", nameBn: "নড়াইল", nameEn: "Narail" },
      { slug: "satkhira-district", nameBn: "সাতক্ষীরা", nameEn: "Satkhira" },
    ],
  },
  {
    slug: "barishal",
    nameBn: "বরিশাল",
    nameEn: "Barishal",
    sortOrder: 5,
    districts: [
      { slug: "barguna-district", nameBn: "বরগুনা", nameEn: "Barguna" },
      { slug: "barishal-district", nameBn: "বরিশাল", nameEn: "Barishal" },
      { slug: "bhola-district", nameBn: "ভোলা", nameEn: "Bhola" },
      { slug: "jhalokathi-district", nameBn: "ঝালকাঠি", nameEn: "Jhalokathi" },
      { slug: "patuakhali-district", nameBn: "পটুয়াখালী", nameEn: "Patuakhali" },
      { slug: "pirojpur-district", nameBn: "পিরোজপুর", nameEn: "Pirojpur" },
    ],
  },
  {
    slug: "sylhet",
    nameBn: "সিলেট",
    nameEn: "Sylhet",
    sortOrder: 6,
    districts: [
      { slug: "habiganj-district", nameBn: "হবিগঞ্জ", nameEn: "Habiganj" },
      { slug: "moulvibazar-district", nameBn: "মৌলভীবাজার", nameEn: "Moulvibazar" },
      { slug: "sunamganj-district", nameBn: "সুনামগঞ্জ", nameEn: "Sunamganj" },
      { slug: "sylhet-district", nameBn: "সিলেট", nameEn: "Sylhet" },
    ],
  },
  {
    slug: "rangpur",
    nameBn: "রংপুর",
    nameEn: "Rangpur",
    sortOrder: 7,
    districts: [
      { slug: "dinajpur-district", nameBn: "দিনাজপুর", nameEn: "Dinajpur" },
      { slug: "gaibandha-district", nameBn: "গাইবান্ধা", nameEn: "Gaibandha" },
      { slug: "kurigram-district", nameBn: "কুড়িগ্রাম", nameEn: "Kurigram" },
      { slug: "lalmonirhat-district", nameBn: "লালমনিরহাট", nameEn: "Lalmonirhat" },
      { slug: "nilphamari-district", nameBn: "নীলফামারী", nameEn: "Nilphamari" },
      { slug: "panchagarh-district", nameBn: "পঞ্চগড়", nameEn: "Panchagarh" },
      { slug: "rangpur-district", nameBn: "রংপুর", nameEn: "Rangpur" },
      { slug: "thakurgaon-district", nameBn: "ঠাকুরগাঁও", nameEn: "Thakurgaon" },
    ],
  },
  {
    slug: "mymensingh",
    nameBn: "ময়মনসিংহ",
    nameEn: "Mymensingh",
    sortOrder: 8,
    districts: [
      { slug: "jamalpur-district", nameBn: "জামালপুর", nameEn: "Jamalpur" },
      { slug: "mymensingh-district", nameBn: "ময়মনসিংহ", nameEn: "Mymensingh" },
      { slug: "netrokona-district", nameBn: "নেত্রকোণা", nameEn: "Netrokona" },
      { slug: "sherpur-district", nameBn: "শেরপুর", nameEn: "Sherpur" },
    ],
  },
];
