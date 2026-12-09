import { BomItem, ChecklistItem } from '../types/gantry';

export const FABRICATION_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-beam-deflection',
    phase: 'mechanical',
    titleEn: 'Verify gantry beam stiffness & sag',
    titleHi: 'गैंट्री बीम की मज़बूती और झुकाव की जाँच',
    detailEn:
      'Measure cantilever droop at Y = 850 mm under torch + cable whip load. Keep deflection < 0.25 mm using 60×60×3 mm tube and opposite-side auxiliary support roller.',
    detailHi:
      'टॉर्च और केबल के भार के साथ 850 mm पर बीम का झुकाव जाँचें। 60×60×3 mm चौकोर पाइप और दूसरी तरफ़ सपोर्ट रोलर से झुकाव 0.25 mm से कम रखें।',
  },
  {
    id: 'chk-racking-span',
    phase: 'mechanical',
    titleEn: 'Space X-axis bearing blocks 300–400 mm apart',
    titleHi: 'X एक्सिस बेयरिंग ब्लॉक 300–400 mm की दूरी पर लगाएँ',
    detailEn:
      'Mount both X linear blocks on the same drive-side rail with at least 300–400 mm center-to-center spacing to prevent single-side drive racking.',
    detailHi:
      'रैकिंग रोकने के लिए एक ही रेल पर दोनों बेयरिंग ब्लॉक कम से कम 300 से 400 mm की दूरी पर लगाएँ।',
  },
  {
    id: 'chk-rack-gear',
    phase: 'mechanical',
    titleEn: 'Finalize helical rack module & planetary gear ratio',
    titleHi: 'रैक और पिनियन का मॉड्यूल और गियर अनुपात तय करना',
    detailEn:
      'Confirm NEMA 23 planetary gearbox ratio (5:1 or 10:1), helical rack module (1.5 or 2.0), and backlash-free pinion engagement along the 2500+ mm X rail.',
    detailHi:
      'NEMA 23 के साथ 5:1 या 10:1 प्लैनेटरी गियरबॉक्स और हेलिकल रैक-पिनियन का मॉड्यूल तय करें और पूरी 2500 mm लंबाई में बिना गैप मेशिंग जाँचें।',
  },
  {
    id: 'chk-fixture-level',
    phase: 'mechanical',
    titleEn: 'Level door fixture & corner datum stopper',
    titleHi: 'डोर फ़िक्सचर को लेवल करें और कोने पर रेफ़रेंस स्टॉपर लगाएँ',
    detailEn:
      'Since there is no Z-axis, level the clamping bed within ±0.5 mm over 8 ft × 2.5 ft and weld a fixed corner stopper + 45° joint reference mark.',
    detailHi:
      'Z एक्सिस न होने के कारण डोर फ़िक्सचर बिल्कुल लेवल होना चाहिए। कोने पर रेफ़रेंस स्टॉपर और 45° जॉइंट का निशान पहले से तय रखें।',
  },
  {
    id: 'chk-steps-per-mm',
    phase: 'calibration',
    titleEn: 'Calibrate X and Y steps/mm independently',
    titleHi: 'X और Y के स्टेप प्रति mm अलग-अलग कैलिब्रेट करें',
    detailEn:
      'Program separate steps/mm values in GRBL/AccelStepper for X (rack + gearbox) and Y (belt/small rack), then verify 1000 mm and 500 mm moves with a tape/dial gauge.',
    detailHi:
      'X और Y के स्टेप प्रति mm अलग होंगे। दोनों को अलग कैलिब्रेट करें और 1000 mm तथा 500 mm चलाकर वास्तविक दूरी नापें।',
  },
  {
    id: 'chk-45-speed',
    phase: 'calibration',
    titleEn: 'Verify constant resultant speed at 45° corner welds',
    titleHi: '45° तिरछी वेल्ड में एक समान टॉर्च स्पीड की जाँच',
    detailEn:
      'Confirm X and Y run equally at 45° (v_x = v_y = v / √2) so the resultant bead width matches straight perimeter and 150 mm center member welds.',
    detailHi:
      '45 डिग्री पर दोनों मोटर बराबर स्पीड पर चलें ताकि टॉर्च की असल गति हर कोण पर एक जैसी रहे और बीड मोटी या पतली न आए।',
  },
  {
    id: 'chk-limit-home',
    phase: 'electrical',
    titleEn: 'Mount Limit & Home switches on X and Y',
    titleHi: 'दोनों एक्सिस पर लिमिट और होम स्विच की जगह तय करें',
    detailEn:
      'Install NC-wired Limit switches at both ends of X (0 & 2500+ mm) and Y (0 & 850+ mm), plus dedicated repeatable Home switches.',
    detailHi:
      'X के दोनों सिरों और Y बीम पर लिमिट स्विच और होम स्विच मज़बूती से लगाएँ।',
  },
  {
    id: 'chk-opto-emi',
    phase: 'electrical',
    titleEn: 'Wire Opto-Relay trigger & HF EMI shielding',
    titleHi: 'ऑप्टो-आइसोलेटेड रिले, शील्डेड केबल और अर्थिंग की जाँच',
    detailEn:
      'Connect Panasonic 400A dry-switch trigger leads to Opto-Relay NO & COM. Route shielded Arduino/stepper cables away from welding leads and earth-bond the control box.',
    detailHi:
      'पैनासोनिक 400A टॉर्च के दो तार रिले के NO और COM में जोड़ें। Arduino और स्टेपर तार शील्डेड रखें, वेल्डिंग केबल से दूर रखें और कंट्रोल बॉक्स की अर्थिंग करें।',
  },
  {
    id: 'chk-estop',
    phase: 'safety',
    titleEn: 'Test dual-circuit Emergency Stop (E-Stop)',
    titleHi: 'एमरजेंसी स्टॉप बटन से मोटर और वेल्डर दोनों रुकने की जाँच',
    detailEn:
      'Verify pressing the mushroom E-Stop immediately cuts TB6600 motor power/enable AND opens the Panasonic CO2 torch trigger circuit.',
    detailHi:
      'जाँच करें कि एमरजेंसी स्टॉप बटन दबाने पर स्टेपर मोटर और वेल्डिंग मशीन ट्रिगर दोनों तुरंत बंद हों।',
  },
  {
    id: 'chk-dry-run',
    phase: 'safety',
    titleEn: 'Execute Dry Run first, then test weld on scrap piece',
    titleHi: 'पहले बिना वेल्डिंग सूखा परीक्षण, फिर स्क्रैप पीस पर वेल्ड',
    detailEn:
      'Run the complete straight + 150 mm center + 45° corner path with the CO2 welder OFF to confirm clearance, then verify arc-start and crater-fill delays on scrap steel.',
    detailHi:
      'पहले वेल्डिंग मशीन बंद रखकर पूरा पाथ चलाकर देखें (ड्राई रन), फिर स्क्रैप पीस पर आर्क-स्टार्ट और क्रेटर-फ़िल डिले के साथ वेल्ड टेस्ट करें।',
  },
];

export const BOM_ITEMS: BomItem[] = [
  {
    id: 'bom-x-motor',
    subsystem: 'X-Axis',
    nameEn: 'NEMA 23 Stepper + Planetary Gearbox',
    nameHi: 'NEMA 23 मोटर + प्लैनेटरी गियरबॉक्स',
    spec: '2.8–3.0 Nm + 5:1 or 10:1 Low-Backlash',
    qty: '1 set',
    notesEn: 'High torque for 2500+ mm single-side gantry acceleration',
    notesHi: '2500+ mm एक्सिस को बिना झटके चलाने के लिए 5:1 या 10:1 गियरबॉक्स',
  },
  {
    id: 'bom-x-rack',
    subsystem: 'X-Axis',
    nameEn: 'Helical Rack & Pinion + Linear Guide Rail',
    nameHi: 'हेलिकल रैक और पिनियन + लीनियर गाइड रेल',
    spec: 'Mod 1.5 Helical Rack (3000 mm) + HGR20 Rail + 2× HGH20CA Blocks',
    qty: '1 rail + 2 blocks',
    notesEn: 'Mount 2 bearing blocks 300–400 mm apart on one side',
    notesHi: 'दोनों बेयरिंग ब्लॉक एक ही साइड पर 300–400 mm दूर लगाएँ',
  },
  {
    id: 'bom-aux-rail',
    subsystem: 'X-Axis',
    nameEn: 'Opposite-Side Auxiliary Support Rail & Roller',
    nameHi: 'दूसरी तरफ़ सहायक सपोर्ट रेल और V-रोलर',
    spec: 'V-Groove / Bearing Roller on 50×50 mm Square Tube',
    qty: '1 set',
    notesEn: 'Prevents cantilever droop of the 850 mm Y-beam',
    notesHi: 'Y बीम के झुकाव और वाइब्रेशन को रोकने के लिए सहायक सपोर्ट',
  },
  {
    id: 'bom-y-motor',
    subsystem: 'Y-Axis',
    nameEn: 'NEMA 17 (or NEMA 16) Stepper Motor',
    nameHi: 'NEMA 17 (या NEMA 16) स्टेपर मोटर',
    spec: '0.45–0.60 Nm, 1.8°/step',
    qty: '1 pc',
    notesEn: 'Drives lightweight torch carriage across 850+ mm Y travel',
    notesHi: 'हल्के टॉर्च कैरिज को 850+ mm Y में चलाने के लिए',
  },
  {
    id: 'bom-y-drive',
    subsystem: 'Y-Axis',
    nameEn: 'Timing Belt Drive / Small Rack & Pinion',
    nameHi: 'टाइमिंग बेल्ट (HTD 3M / GT2) या छोटा रैक-पिनियन',
    spec: 'HTD 3M 15mm Belt + 20T Pulley + MGN12/HGR15 Linear Rail',
    qty: '1 set',
    notesEn: 'Keep torch side light; add manual Z screw clamp for torch height',
    notesHi: 'टॉर्च साइड हल्की रखें; ऊँचाई के लिए मैन्युअल Z क्लैंप लगाएँ',
  },
  {
    id: 'bom-frame',
    subsystem: 'Frame & Fixture',
    nameEn: 'Heavy Square Pipe Frame & Door Clamping Fixture',
    nameHi: 'चौकोर पाइप फ्रेम और डोर क्लैंपिंग फ़िक्सचर',
    spec: '60×60×3 mm / 80×80×4 mm MS Square Tube, Leveling Pads, Corner Stopper',
    qty: '1 assembly',
    notesEn: 'Fits 8 ft × 2.5 ft (2440×762 mm) door with 150 mm center member',
    notesHi: '8×2.5 फ़ीट डोर और 150 mm बीच के मेंबर के लिए बिल्कुल लेवल बेड',
  },
  {
    id: 'bom-drivers',
    subsystem: 'Electronics & Safety',
    nameEn: 'TB6600 Stepper Drivers + 24V/36V SMPS',
    nameHi: 'TB6600 स्टेपर ड्राइवर + 24V/36V पावर सप्लाई',
    spec: '4.0A Microstepping Driver (1/16), 36V 10A PSU',
    qty: '2 drivers + 1 PSU',
    notesEn: 'Separate drivers for X (NEMA 23) and Y (NEMA 17)',
    notesHi: 'X और Y दोनों मोटर के लिए अलग TB6600 ड्राइवर',
  },
  {
    id: 'bom-ctrl',
    subsystem: 'Electronics & Safety',
    nameEn: 'Arduino Controller + Opto-Isolated Relay + E-Stop',
    nameHi: 'Arduino + ऑप्टो-आइसोलेटेड रिले + एमरजेंसी स्टॉप',
    spec: 'Arduino Uno/Mega (GRBL/AccelStepper), 5V Opto-Relay, NC E-Stop, Shielded Cable',
    qty: '1 control box',
    notesEn: 'Connect Panasonic 400A dry trigger to Relay NO/COM; earth-bond box',
    notesHi: 'पैनासोनिक 400A ट्रिगर NO/COM में जोड़ें; शील्डेड केबल और अर्थिंग ज़रूरी',
  },
];
