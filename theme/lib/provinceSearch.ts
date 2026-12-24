// Thai province search haystack — Thai name + romanization + common nicknames
// so checkout can filter 77 options by either script ("ชัยภูมิ" / "chaiyaphum").
const PAIRS: Array<[string, string, ...string[]]> = [
  ['กรุงเทพมหานคร', 'Bangkok', 'กรุงเทพ', 'krung thep'],
  ['กระบี่', 'Krabi'],
  ['กาญจนบุรี', 'Kanchanaburi'],
  ['กาฬสินธุ์', 'Kalasin'],
  ['กำแพงเพชร', 'Kamphaeng Phet'],
  ['ขอนแก่น', 'Khon Kaen'],
  ['จันทบุรี', 'Chanthaburi'],
  ['ฉะเชิงเทรา', 'Chachoengsao'],
  ['ชลบุรี', 'Chonburi', 'Chon Buri', 'พัทยา', 'pattaya'],
  ['ชัยนาท', 'Chai Nat', 'Chainat'],
  ['ชัยภูมิ', 'Chaiyaphum'],
  ['ชุมพร', 'Chumphon'],
  ['เชียงราย', 'Chiang Rai'],
  ['เชียงใหม่', 'Chiang Mai'],
  ['ตรัง', 'Trang'],
  ['ตราด', 'Trat'],
  ['ตาก', 'Tak'],
  ['นครนายก', 'Nakhon Nayok'],
  ['นครปฐม', 'Nakhon Pathom'],
  ['นครพนม', 'Nakhon Phanom'],
  ['นครราชสีมา', 'Nakhon Ratchasima', 'โคราช', 'korat'],
  ['นครศรีธรรมราช', 'Nakhon Si Thammarat'],
  ['นครสวรรค์', 'Nakhon Sawan'],
  ['นนทบุรี', 'Nonthaburi'],
  ['นราธิวาส', 'Narathiwat'],
  ['น่าน', 'Nan'],
  ['บึงกาฬ', 'Bueng Kan'],
  ['บุรีรัมย์', 'Buriram', 'Buri Ram'],
  ['ปทุมธานี', 'Pathum Thani', 'Pathumthani'],
  ['ประจวบคีรีขันธ์', 'Prachuap Khiri Khan', 'ประจวบ'],
  ['ปราจีนบุรี', 'Prachinburi', 'Prachin Buri'],
  ['ปัตตานี', 'Pattani'],
  ['พระนครศรีอยุธยา', 'Ayutthaya', 'Phra Nakhon Si Ayutthaya', 'อยุธยา'],
  ['พะเยา', 'Phayao'],
  ['พังงา', 'Phang Nga'],
  ['พัทลุง', 'Phatthalung'],
  ['พิจิตร', 'Phichit'],
  ['พิษณุโลก', 'Phitsanulok'],
  ['เพชรบุรี', 'Phetchaburi'],
  ['เพชรบูรณ์', 'Phetchabun'],
  ['แพร่', 'Phrae'],
  ['ภูเก็ต', 'Phuket'],
  ['มหาสารคาม', 'Maha Sarakham'],
  ['มุกดาหาร', 'Mukdahan'],
  ['แม่ฮ่องสอน', 'Mae Hong Son'],
  ['ยโสธร', 'Yasothon'],
  ['ยะลา', 'Yala'],
  ['ร้อยเอ็ด', 'Roi Et'],
  ['ระนอง', 'Ranong'],
  ['ระยอง', 'Rayong'],
  ['ราชบุรี', 'Ratchaburi'],
  ['ลพบุรี', 'Lopburi', 'Lop Buri'],
  ['ลำปาง', 'Lampang'],
  ['ลำพูน', 'Lamphun'],
  ['เลย', 'Loei'],
  ['ศรีสะเกษ', 'Sisaket', 'Si Sa Ket'],
  ['สกลนคร', 'Sakon Nakhon'],
  ['สงขลา', 'Songkhla'],
  ['สตูล', 'Satun'],
  ['สมุทรปราการ', 'Samut Prakan'],
  ['สมุทรสงคราม', 'Samut Songkhram'],
  ['สมุทรสาคร', 'Samut Sakhon'],
  ['สระแก้ว', 'Sa Kaeo', 'Sakaeo'],
  ['สระบุรี', 'Saraburi'],
  ['สิงห์บุรี', 'Sing Buri', 'Singburi'],
  ['สุโขทัย', 'Sukhothai'],
  ['สุพรรณบุรี', 'Suphan Buri', 'Suphanburi'],
  ['สุราษฎร์ธานี', 'Surat Thani'],
  ['สุรินทร์', 'Surin'],
  ['หนองคาย', 'Nong Khai'],
  ['หนองบัวลำภู', 'Nong Bua Lamphu'],
  ['อ่างทอง', 'Ang Thong'],
  ['อำนาจเจริญ', 'Amnat Charoen'],
  ['อุดรธานี', 'Udon Thani'],
  ['อุตรดิตถ์', 'Uttaradit'],
  ['อุทัยธานี', 'Uthai Thani'],
  ['อุบลราชธานี', 'Ubon Ratchathani'],
];

const HAYSTACK = new Map<string, string>();
for (const pair of PAIRS) {
  const tokens = pair.join(' ').toLowerCase();
  for (const name of pair) HAYSTACK.set(name.toLowerCase(), tokens);
}

export function locationHaystack(option: string): string {
  const key = option.trim().toLowerCase();
  const mapped = HAYSTACK.get(key);
  if (mapped) return `${key} ${mapped}`;
  for (const [name, tokens] of HAYSTACK) {
    if (key.includes(name) || name.includes(key)) return `${key} ${tokens}`;
  }
  return key;
}

export function filterLocations(options: string[], query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter((opt) => locationHaystack(opt).includes(q));
}
