'use strict';
// Dated market snapshot and bilingual crop labels. See README for attribution.
const dict = {
  "Alasande Gram": "ಅಲಸಂದೆ ಕಾಳು",
  "Alsandikai": "ಅಲಸಂದೆ ಕಾಯಿ",
  "Apple": "ಸೇಬು",
  "Arecanut(Betelnut/Supari)": "ಅಡಿಕೆ",
  "Ashgourd": "ಬೂದುಗುಂಬಳ",
  "Avare Dal": "ಅವರೆ ಬೇಳೆ",
  "Bajra(Pearl Millet/Cumbu)": "ಸಜ್ಜೆ",
  "Banana": "ಬಾಳೆಹಣ್ಣು",
  "Banana - Green": "ಬಾಳೆಕಾಯಿ",
  "Barley(Jau)": "ಬಾರ್ಲಿ",
  "Beans": "ಬೀನ್ಸ್",
  "Beetroot": "ಬೀಟ್‌ರೂಟ್",
  "Bengal Gram Dal(Chana Dal)": "ಕಡಲೆ ಬೇಳೆ",
  "Bengal Gram(Gram)(Whole)": "ಕಡಲೆ ಕಾಳು",
  "Betal Leaves": "ವೀಳ್ಯದೆಲೆ",
  "Bitter gourd": "ಹಾಗಲಕಾಯಿ",
  "Black Gram Dal(Urd Dal)": "ಉದ್ದಿನ ಬೇಳೆ",
  "Black Gram(Urd Beans)(Whole)": "ಉದ್ದು",
  "Black pepper": "ಕರಿಮೆಣಸು",
  "Borehannu": "ಬೋರೆಹಣ್ಣು",
  "Bottle gourd": "ಸೋರೆಕಾಯಿ",
  "Brinjal": "ಬದನೆಕಾಯಿ",
  "Bull": "ಹೋರಿ",
  "Bullar": "ಬುಲ್ಲರ್",
  "Bunch Beans": "ಗೋರಿಕಾಯಿ",
  "Cabbage": "ಎಲೆಕೋಸು",
  "Calf": "ಕರು",
  "Capsicum": "ದಪ್ಪ ಮೆಣಸಿನಕಾಯಿ",
  "Carrot": "ಕ್ಯಾರೆಟ್",
  "Cashewnuts": "ಗೋಡಂಬಿ",
  "Castor Seed": "ಹರಳು ಬೀಜ",
  "Cauliflower": "ಹೂಕೋಸು",
  "Chapparad Avare": "ಚಪ್ಪರದ ಅವರೆ",
  "Chennangi Dal": "ಚೆನ್ನಂಗಿ ಬೇಳೆ",
  "Chikoos(Sapota)": "ಸಪೋಟ",
  "Chili Red": "ಕೆಂಪು ಮೆಣಸಿನಕಾಯಿ",
  "Chilly Capsicum": "ಮೆಣಸಿನಕಾಯಿ",
  "Chrysanthemum(Loose)": "ಸೇವಂತಿಗೆ",
  "Coconut": "ತೆಂಗಿನಕಾಯಿ",
  "Copra": "ಕೊಬ್ಬರಿ",
  "Coriander(Leaves)": "ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು",
  "Corriander seed": "ಕೊತ್ತಂಬರಿ ಬೀಜ",
  "Cotton": "ಹತ್ತಿ",
  "Cotton Seed": "ಹತ್ತಿ ಬೀಜ",
  "Cow": "ಹಸು",
  "Cowpea(Lobia/Karamani)": "ಅಲಸಂದೆ",
  "Cowpea(Veg)": "ಅಲಸಂದೆ ತರಕಾರಿ",
  "Cucumbar(Kheera)": "ಸೌತೆಕಾಯಿ",
  "Drumstick": "ನುಗ್ಗೆಕಾಯಿ",
  "Dry Chillies": "ಒಣ ಮೆಣಸಿನಕಾಯಿ",
  "Dry Grapes": "ಒಣದ್ರಾಕ್ಷಿ",
  "Duster Beans": "ಡಸ್ಟರ್ ಬೀನ್ಸ್",
  "Elephant Yam(Suran)/Amorphophallus": "ಸುವರ್ಣಗಡ್ಡೆ",
  "Flowers-Others": "ಇತರ ಹೂವು",
  "Foxtail Millet(Navane)": "ನವಣೆ",
  "Garlic": "ಬೆಳ್ಳುಳ್ಳಿ",
  "Ginger(Dry)": "ಒಣ ಶುಂಠಿ",
  "Ginger(Green)": "ಹಸಿ ಶುಂಠಿ",
  "Goat": "ಮೇಕೆ",
  "Grapes": "ದ್ರಾಕ್ಷಿ",
  "Green Avare(W)": "ಅವರೆಕಾಯಿ",
  "Green Chilli": "ಹಸಿ ಮೆಣಸಿನಕಾಯಿ",
  "Green Gram Dal(Moong Dal)": "ಹೆಸರು ಬೇಳೆ",
  "Green Gram(Moong)(Whole)": "ಹೆಸರು ಕಾಳು",
  "Green Peas": "ಹಸಿ ಬಟಾಣಿ",
  "Ground Nut Seed": "ಶೇಂಗಾ ಬೀಜ",
  "Groundnut": "ಕಡಲೆಕಾಯಿ",
  "Guava": "ಸೀಬೆಹಣ್ಣು",
  "Gur(Jaggery)": "ಬೆಲ್ಲ",
  "Gurellu": "ಗುರೆಳ್ಳು",
  "Honge seed": "ಹೊಂಗೆ ಬೀಜ",
  "Jack Fruit(Ripe)": "ಹಲಸಿನಹಣ್ಣು",
  "Jowar(Sorghum)": "ಜೋಳ",
  "Karbuja(Musk Melon)": "ಕರಬೂಜ",
  "Knool Khol": "ನವಿಲುಕೋಸು",
  "Kulthi(Horse Gram)": "ಹುರುಳಿ",
  "Ladies Finger": "ಬೆಂಡೆಕಾಯಿ",
  "Lime": "ನಿಂಬೆ",
  "Linseed": "ಅಗಸೆ",
  "Lint": "ಹತ್ತಿ ನಾರು",
  "Maize": "ಮೆಕ್ಕೆಜೋಳ",
  "Mango": "ಮಾವಿನಹಣ್ಣು",
  "Marigold(Calcutta)": "ಚೆಂಡು ಹೂವು",
  "Mataki": "ಮಟಕಿ",
  "Methi Seeds": "ಮೆಂತ್ಯೆ",
  "Mousambi(Sweet Lime)": "ಮೂಸಂಬಿ",
  "Mustard": "ಸಾಸಿವೆ",
  "Neem Seed": "ಬೇವಿನ ಬೀಜ",
  "Niger Seed(Ramtil)": "ಗುರೆಳ್ಳು ಬೀಜ",
  "Onion": "ಈರುಳ್ಳಿ",
  "Orange": "ಕಿತ್ತಳೆ",
  "Ox": "ಎತ್ತು",
  "Paddy(Common)": "ಭತ್ತ",
  "Papaya": "ಪಪ್ಪಾಯಿ",
  "Peas Wet": "ಬಟಾಣಿ",
  "Pineapple": "ಅನಾನಸ್",
  "Pomegranate": "ದಾಳಿಂಬೆ",
  "Potato": "ಆಲೂಗಡ್ಡೆ",
  "Raddish": "ಮೂಲಂಗಿ",
  "Ragi(Finger Millet)": "ರಾಗಿ",
  "Ram": "ಟಗರು",
  "Red gram split/Arhar dal/Tur dal": "ತೊಗರಿ ಬೇಳೆ",
  "Red gram/Arhar/Tur(whole)": "ತೊಗರಿ ಕಾಳು",
  "Rice": "ಅಕ್ಕಿ",
  "Ridgeguard(Tori)": "ಹೀರೇಕಾಯಿ",
  "Rose(Loose))": "ಗುಲಾಬಿ",
  "Safflower": "ಕುಸುಬೆ",
  "Sajje": "ಸಜ್ಜೆ ಕಾಳು",
  "Same/Savi": "ಸಾಮೆ",
  "Seemebadnekai": "ಸೀಮೆಬದನೆಕಾಯಿ",
  "Seetapal": "ಸೀತಾಫಲ",
  "Sesamum(Sesame,Gingelly,Til)": "ಎಳ್ಳು",
  "She Buffalo": "ಎಮ್ಮೆ",
  "She Goat": "ಹೆಣ್ಣು ಮೇಕೆ",
  "Sheep": "ಕುರಿ",
  "Snakeguard": "ಪಡವಲಕಾಯಿ",
  "Soapnut(Antawala/Retha)": "ಅಂಟುವಾಳ",
  "Soyabean": "ಸೋಯಾಬೀನ್",
  "Sunflower/Sunflower Seed": "ಸೂರ್ಯಕಾಂತಿ",
  "Sweet Potato": "ಗೆಣಸು",
  "Sweet Pumpkin": "ಸಿಹಿಗುಂಬಳ",
  "Tamarind Fruit": "ಹುಣಸೆಹಣ್ಣು",
  "Tamarind Seed": "ಹುಣಸೆ ಬೀಜ",
  "Tender Coconut": "ಎಳನೀರು",
  "Thogrikai": "ತೊಗರಿಕಾಯಿ",
  "Thondekai": "ತೊಂಡೆಕಾಯಿ",
  "Tomato": "ಟೊಮೇಟೊ",
  "Turmeric": "ಅರಿಶಿನ",
  "Water Melon": "ಕಲ್ಲಂಗಡಿ",
  "Wheat": "ಗೋಧಿ",
  "White Pumpkin": "ಬಿಳಿ ಕುಂಬಳ"
};
const seed = {
  "Banana": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Elakki Bale",
      "Local",
      2300,
      5000,
      6200
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Pachha Bale",
      "Local",
      800,
      1200,
      2200
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Nendra Bale",
      "Local",
      1000,
      2400,
      3800
    ],
    [
      "2026-12-15",
      "Udupi APMC",
      "Udupi",
      "Medium",
      "Local",
      1200,
      2000,
      4500
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Pachha Bale",
      "Local",
      600,
      1400,
      2200
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Elakki Bale",
      "Local",
      1000,
      4600,
      8200
    ]
  ],
  "Brinjal": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Round/Long",
      "Local",
      600,
      700,
      1200
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Other",
      "Local",
      1000,
      1100,
      1200
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Brinjal",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Brinjal",
      "Local",
      1500,
      1800,
      2000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Brinjal",
      "Local",
      1000,
      2000,
      2400
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Brinjal",
      "Local",
      2400,
      2800,
      3000
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Brinjal",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Kadur APMC",
      "Chikkamagaluru",
      "Brinjal",
      "Medium",
      2776,
      2776,
      2776
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Round",
      "Local",
      1200,
      1400,
      1600
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Other",
      "Large",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Round/Long",
      "Local",
      1000,
      1300,
      1600
    ],
    [
      "2026-12-15",
      "Nanjangud APMC",
      "Mysuru",
      "Brinjal",
      "Local",
      2380,
      2777,
      3333
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Brinjal",
      "Medium",
      1500,
      1800,
      2100
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Brinjal",
      "Medium",
      1600,
      1700,
      1800
    ]
  ],
  "Bottle gourd": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Bottle Gourd",
      "Local",
      1000,
      2000,
      2600
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Bottle Gourd",
      "Local",
      2000,
      2400,
      2600
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Bottle Gourd",
      "Local",
      1000,
      1200,
      1300
    ]
  ],
  "Carrot": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Carrot",
      "Local",
      1000,
      2900,
      3900
    ],
    [
      "2026-12-15",
      "Malur APMC",
      "Kolar",
      "Carrot",
      "Local",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Carrot",
      "Local",
      1500,
      2000,
      2500
    ],
    [
      "2026-12-15",
      "Nanjangud APMC",
      "Mysuru",
      "Carrot",
      "Local",
      2380,
      2777,
      3333
    ],
    [
      "2026-12-15",
      "Kadur APMC",
      "Chikkamagaluru",
      "Pusakesar",
      "Medium",
      4165,
      4165,
      4165
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Carrot",
      "Local",
      1500,
      1700,
      2000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Carrot",
      "Local",
      2500,
      2500,
      2500
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Other",
      "Medium",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Carrot",
      "Local",
      3800,
      4200,
      4800
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Carrot",
      "Local",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Carrot",
      "Local",
      3000,
      4000,
      4400
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Carrot",
      "Local",
      5000,
      5500,
      6000
    ]
  ],
  "Thogrikai": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Thogarikai",
      "Local",
      1000,
      3000,
      4000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Thogarikai",
      "Local",
      3800,
      4000,
      4200
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Thogarikai",
      "Local",
      3600,
      3800,
      4000
    ]
  ],
  "Gurellu": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Gurellu",
      "Local",
      10000,
      10000,
      10000
    ]
  ],
  "Arecanut(Betelnut/Supari)": [
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Bilegotu",
      "Local",
      13002,
      24899,
      26900
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "api",
      "Local",
      45699,
      45699,
      45699
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Kempugotu",
      "Large",
      26719,
      26919,
      27699
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Tattibettee",
      "Large",
      30169,
      32169,
      40299
    ],
    [
      "2026-12-15",
      "Bantwala APMC",
      "Dakshina Kannada",
      "Cqca",
      "Local",
      18000,
      29900,
      30000
    ],
    [
      "2026-12-15",
      "Bantwala APMC",
      "Dakshina Kannada",
      "Old Variety",
      "Local",
      35000,
      41500,
      53000
    ],
    [
      "2026-12-15",
      "Honnavar APMC",
      "Uttara Kannada",
      "Hosa Chali",
      "Local",
      35000,
      36000,
      37000
    ],
    [
      "2026-12-15",
      "Honnavar APMC",
      "Uttara Kannada",
      "Hale Chali",
      "Local",
      42000,
      43000,
      44000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Kempugotu",
      "Local",
      14800,
      20450,
      26099
    ],
    [
      "2026-12-15",
      "Kundapura APMC",
      "Udupi",
      "Hale Chali",
      "Local",
      35000,
      43000,
      45000
    ],
    [
      "2026-12-15",
      "Puttur APMC",
      "Dakshina Kannada",
      "Cqca",
      "Local",
      20000,
      27000,
      28000
    ],
    [
      "2026-12-15",
      "Kumta APMC",
      "Uttara Kannada",
      "Chali",
      "Local",
      33151,
      34964,
      35335
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Kempugotu",
      "Local",
      18166,
      26799,
      32399
    ],
    [
      "2026-12-15",
      "Shikaripura APMC",
      "Shivamogga",
      "Rashi",
      "FAQ",
      41500,
      42316,
      42500
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Chali",
      "Large",
      32699,
      34899,
      38500
    ],
    [
      "2026-12-15",
      "Belthangdi APMC",
      "Dakshina Kannada",
      "New Variety",
      "Local",
      25000,
      26500,
      35500
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Chali",
      "Local",
      32399,
      38451,
      50000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Bette",
      "Local",
      36061,
      36720,
      37499
    ],
    [
      "2026-12-15",
      "Sagar APMC",
      "Shivamogga",
      "Rashi",
      "Local",
      40999,
      40999,
      40999
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Sippegotu",
      "Medium",
      11000,
      11000,
      11000
    ],
    [
      "2026-12-15",
      "Holalkere APMC",
      "Chitradurga",
      "Other",
      "Local",
      20508,
      23965,
      28000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Rashi",
      "Local",
      36510,
      36510,
      36510
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Cqca",
      "Local",
      12909,
      22199,
      27799
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Rashi",
      "Local",
      39709,
      42699,
      44999
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Other",
      "Local",
      41633,
      41633,
      41633
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Hosa Chali",
      "Large",
      27118,
      28929,
      31729
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Bilegotu",
      "Large",
      23599,
      25799,
      28399
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Rashi",
      "Large",
      39000,
      40899,
      41949
    ],
    [
      "2026-12-15",
      "Sulya APMC",
      "Dakshina Kannada",
      "Old Variety",
      "Local",
      37000,
      42000,
      45000
    ],
    [
      "2026-12-15",
      "Bhadravathi APMC",
      "Shivamogga",
      "Other",
      "Local",
      23000,
      32221,
      39428
    ],
    [
      "2026-12-15",
      "Sagar APMC",
      "Shivamogga",
      "Chali",
      "Local",
      33842,
      33842,
      34100
    ],
    [
      "2026-12-15",
      "APMC THIRTHAHALLI",
      "Shivamogga",
      "Churu",
      "Local",
      22600,
      22900,
      22900
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Chali",
      "Local",
      29299,
      36169,
      41099
    ],
    [
      "2026-12-15",
      "Sulya APMC",
      "Dakshina Kannada",
      "Cqca",
      "Local",
      18000,
      25000,
      30000
    ],
    [
      "2026-12-15",
      "Channagiri APMC",
      "Davangere",
      "Rashi",
      "Grade Range-1",
      43212,
      43767,
      45181
    ],
    [
      "2026-12-15",
      "Bantwala APMC",
      "Dakshina Kannada",
      "New Variety",
      "Local",
      30000,
      34000,
      35000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Rashi",
      "Local",
      39111,
      41360,
      43039
    ],
    [
      "2026-12-15",
      "Puttur APMC",
      "Dakshina Kannada",
      "New Variety",
      "Local",
      28000,
      30000,
      35500
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Hosa Chali",
      "Local",
      28899,
      30499,
      37520
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Tattibettee",
      "Local",
      31969,
      36821,
      39621
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Cqca",
      "Large",
      20699,
      25399,
      28939
    ],
    [
      "2026-12-15",
      "Belthangdi APMC",
      "Dakshina Kannada",
      "Cqca",
      "Local",
      16000,
      19000,
      24000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Bilegotu",
      "Local",
      21199,
      24183,
      27899
    ],
    [
      "2026-12-15",
      "Bhadravathi APMC",
      "Shivamogga",
      "Sippegotu",
      "Local",
      10300,
      10300,
      11000
    ],
    [
      "2026-12-15",
      "Kundapura APMC",
      "Udupi",
      "Hosa Chali",
      "Local",
      25000,
      30000,
      35000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "EDI",
      "Medium",
      20000,
      23963,
      27927
    ],
    [
      "2026-12-15",
      "APMC THIRTHAHALLI",
      "Shivamogga",
      "Sippegotu",
      "Local",
      13999,
      13999,
      13999
    ],
    [
      "2026-12-15",
      "APMC THIRTHAHALLI",
      "Shivamogga",
      "Gorabalu",
      "Local",
      23000,
      30679,
      31000
    ]
  ],
  "Cucumbar(Kheera)": [
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Cucumbar",
      "Local",
      600,
      1250,
      1900
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Cucumbar",
      "Local",
      400,
      500,
      600
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Cucumbar",
      "Local",
      800,
      2000,
      2700
    ],
    [
      "2026-12-15",
      "Yarahalli APMC",
      "Mysuru",
      "Cucumbar",
      "Small",
      1383,
      1383,
      1383
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Cucumbar",
      "Local",
      900,
      1000,
      1500
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Cucumbar",
      "Medium",
      2000,
      2250,
      2500
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Cucumbar",
      "Local",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Cucumbar",
      "Medium",
      1400,
      1800,
      2100
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Cucumbar",
      "Local",
      2400,
      2800,
      3000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Cucumbar",
      "Local",
      2600,
      2700,
      2800
    ]
  ],
  "Tomato": [
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Tomato",
      "Local",
      1500,
      1700,
      2000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Tomato",
      "Local",
      1200,
      1200,
      1300
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Tomato",
      "Large",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Kadur APMC",
      "Chikkamagaluru",
      "Tomato",
      "Medium",
      1040,
      1040,
      1612
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Tomato",
      "Local",
      800,
      1200,
      2600
    ],
    [
      "2026-12-15",
      "Gundlupet APMC",
      "Chamarajanagar",
      "Tomato",
      "Local",
      2400,
      2500,
      2600
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Tomato",
      "Local",
      2500,
      2700,
      2800
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Tomato",
      "Local",
      800,
      1400,
      2000
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Tomato",
      "Medium",
      1200,
      1500,
      1800
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Tomato",
      "Local",
      1300,
      1500,
      1800
    ],
    [
      "2026-12-15",
      "Nanjangud APMC",
      "Mysuru",
      "Tomato",
      "Local",
      3700,
      4166,
      4666
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Tomato",
      "Local",
      2500,
      3000,
      3500
    ]
  ],
  "Green Chilli": [
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Green Chilly",
      "Local",
      3500,
      4200,
      5100
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Green Chilly",
      "Local",
      2500,
      3000,
      4000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Green Chilly",
      "Local",
      3000,
      3000,
      3000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Green Chilly",
      "Local",
      6500,
      7000,
      7600
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Green Chilly",
      "Local",
      3000,
      4500,
      6000
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Green Chilly",
      "Medium",
      4000,
      4500,
      5000
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Green Chilly",
      "Local",
      2500,
      2700,
      3000
    ],
    [
      "2026-12-15",
      "Gundlupet APMC",
      "Chamarajanagar",
      "Green Chilly",
      "Local",
      7100,
      7100,
      7200
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Green Chilly",
      "Local",
      3600,
      3800,
      4200
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Green Chilly",
      "Large",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Green Chilly",
      "Local",
      1000,
      2700,
      3800
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Green Chilly",
      "Medium",
      4000,
      4400,
      4800
    ]
  ],
  "Cotton": [
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Other",
      "Local",
      8200,
      9000,
      9800
    ],
    [
      "2026-12-15",
      "Ranebennur APMC",
      "Haveri",
      "Narma BT Cotton",
      "FAQ",
      4156,
      9433,
      12389
    ],
    [
      "2026-12-15",
      "Bailahongal APMC",
      "Belagavi",
      "DCH-32(Unginned)",
      "Local",
      9600,
      11492,
      12500
    ],
    [
      "2026-12-15",
      "Chitradurga APMC",
      "Chitradurga",
      "DCH-32(Unginned)",
      "Local",
      2169,
      9740,
      12759
    ],
    [
      "2026-12-15",
      "Manvi APMC",
      "Raichur",
      "Suyodhar  (Ginned)",
      "Non-FAQ",
      9500,
      9500,
      9500
    ],
    [
      "2026-12-15",
      "Raichur APMC",
      "Raichur",
      "H4",
      "FAQ",
      8500,
      9384,
      9750
    ],
    [
      "2026-12-15",
      "Talikot APMC",
      "Vijayapura",
      "Cotton (Ginned)",
      "FAQ",
      9001,
      9756,
      9826
    ],
    [
      "2026-12-15",
      "Soundati APMC",
      "Belagavi",
      "Narma BT Cotton",
      "Local",
      7500,
      9650,
      11200
    ],
    [
      "2026-12-15",
      "Kanakagiri APMC",
      "Koppal",
      "Narma BT Cotton",
      "Non-FAQ",
      8725,
      9200,
      9650
    ],
    [
      "2026-12-15",
      "Vijayapura APMC",
      "Vijayapura",
      "Bunny",
      "Local",
      8801,
      9736,
      9861
    ],
    [
      "2026-12-15",
      "Haveri APMC",
      "Haveri",
      "Narma BT Cotton",
      "FAQ",
      4510,
      6669,
      9021
    ],
    [
      "2026-12-15",
      "Indi APMC",
      "Vijayapura",
      "Bunny",
      "Non-FAQ",
      8700,
      9500,
      9800
    ]
  ],
  "Sunflower/Sunflower Seed": [
    [
      "2026-12-15",
      "Bagalkot APMC",
      "Bagalkot",
      "Sunflower",
      "Local",
      6511,
      7041,
      7251
    ],
    [
      "2026-12-15",
      "Kustagi APMC",
      "Koppal",
      "Hybrid",
      "FAQ",
      7400,
      7400,
      7400
    ],
    [
      "2026-12-15",
      "Ranebennur APMC",
      "Haveri",
      "Sunflower",
      "FAQ",
      6600,
      6600,
      6600
    ],
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Hybrid",
      "Local",
      4800,
      6797,
      8659
    ],
    [
      "2026-12-15",
      "Lingasugur APMC",
      "Raichur",
      "Sunflower",
      "Non-FAQ",
      7720,
      7720,
      7720
    ],
    [
      "2026-12-15",
      "Hungund APMC",
      "Bagalkot",
      "Local",
      "FAQ",
      7600,
      7600,
      7600
    ],
    [
      "2026-12-15",
      "Maski APMC",
      "Raichur",
      "Sunflower",
      "FAQ",
      7720,
      7720,
      7720
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Sunflower",
      "FAQ",
      5582,
      7196,
      7423
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Sunflower",
      "Non-FAQ",
      6000,
      6500,
      6800
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Sunflower",
      "Non-FAQ",
      5800,
      6464,
      7150
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Sunflower",
      "Non-FAQ",
      6269,
      6412,
      6540
    ],
    [
      "2026-12-15",
      "Vijayapura APMC",
      "Vijayapura",
      "Sunflower",
      "Local",
      6986,
      6986,
      6986
    ]
  ],
  "Beetroot": [
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Beetroot",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Beetroot",
      "Large",
      2500,
      3000,
      3500
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Beetroot",
      "Local",
      2800,
      3000,
      3200
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Beetroot",
      "Local",
      800,
      1600,
      2400
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Beetroot",
      "Local",
      1500,
      1700,
      2000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Beetroot",
      "Local",
      2000,
      2000,
      2000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Beetroot",
      "Local",
      2400,
      2800,
      3000
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Beetroot",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Beetroot",
      "Local",
      1200,
      1600,
      2000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Beetroot",
      "Medium",
      1400,
      1500,
      1600
    ]
  ],
  "Drumstick": [
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Drumstick",
      "Local",
      4000,
      5000,
      6000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Drumstick",
      "Local",
      900,
      1700,
      3000
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Drumstick",
      "Local",
      8000,
      9000,
      10000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Drumstick",
      "Local",
      10000,
      11000,
      12000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Drumstick",
      "Local",
      7500,
      9000,
      10000
    ]
  ],
  "Knool Khol": [
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Knool Khol",
      "Local",
      1500,
      2000,
      2500
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Knool Khol",
      "Local",
      1600,
      2100,
      2600
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Knool Khol",
      "Local",
      1000,
      2500,
      3400
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Knool Khol",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Knool Khol",
      "Medium",
      1900,
      2300,
      2500
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Knool Khol",
      "Medium",
      2000,
      2300,
      2600
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Knool Khol",
      "Local",
      1500,
      1700,
      2000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Knool Khol",
      "Local",
      2000,
      2500,
      2800
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Knool Khol",
      "Local",
      1800,
      2000,
      2200
    ]
  ],
  "Garlic": [
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Garlic",
      "Local",
      10000,
      17000,
      26000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Garlic",
      "Local",
      13000,
      15200,
      16200
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Garlic",
      "Medium",
      8000,
      13500,
      23000
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Other",
      "Medium",
      15000,
      17000,
      18500
    ]
  ],
  "Cabbage": [
    [
      "2026-12-15",
      "Yarahalli APMC",
      "Mysuru",
      "Cabbage",
      "Small",
      1383,
      1383,
      1383
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Cabbage",
      "Medium",
      500,
      550,
      600
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Cabbage",
      "Local",
      1000,
      1200,
      1200
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Cabbage",
      "Local",
      400,
      800,
      1000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Cabbage",
      "Local",
      1000,
      1100,
      1200
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Cabbage",
      "Local",
      600,
      700,
      800
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Cabbage",
      "Local",
      800,
      1400,
      2200
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Cabbage",
      "Large",
      3500,
      4000,
      4500
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Cabbage",
      "Local",
      800,
      900,
      1000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Cabbage",
      "Local",
      1200,
      1500,
      1600
    ]
  ],
  "Black Gram(Urd Beans)(Whole)": [
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Black Gram (Whole)",
      "Non-FAQ",
      8589,
      8682,
      8869
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Black Gram (Whole)",
      "FAQ",
      8897,
      9059,
      9099
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Black Gram (Whole)",
      "Non-FAQ",
      2050,
      2050,
      2050
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Black Gram (Whole)",
      "Local",
      7125,
      7125,
      7125
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Black Gram (Whole)",
      "Non-FAQ",
      5111,
      9254,
      9829
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Black Gram (Whole)",
      "Non-FAQ",
      7200,
      8100,
      9100
    ],
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Black Gram (Whole)",
      "FAQ",
      7400,
      9200,
      9300
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Black Gram (Whole)",
      "FAQ",
      12000,
      12500,
      13000
    ]
  ],
  "Safflower": [
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Safflower",
      "Non-FAQ",
      6030,
      6189,
      6253
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Safflower",
      "Local",
      6010,
      6202,
      6310
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Safflower",
      "Local",
      6300,
      6650,
      6800
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Safflower",
      "FAQ",
      6032,
      6263,
      6379
    ]
  ],
  "Onion": [
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Onion",
      "Medium",
      3500,
      4500,
      5000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Local",
      "Medium",
      1500,
      1700,
      2000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Puna",
      "Local",
      2000,
      3000,
      3500
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Bangalore-Samall",
      "Small",
      500,
      1000,
      1500
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Onion",
      "Local",
      2500,
      3700,
      4600
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Local",
      "Local",
      500,
      4700,
      5100
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Puna",
      "Local",
      1000,
      4500,
      4800
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Local",
      "Local",
      2500,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Onion",
      "Medium",
      500,
      2000,
      3000
    ],
    [
      "2026-12-15",
      "Udupi APMC",
      "Udupi",
      "Onion",
      "Local",
      3000,
      3100,
      3200
    ],
    [
      "2026-12-15",
      "Bagalkot APMC",
      "Bagalkot",
      "Onion",
      "Local",
      850,
      1700,
      3000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Local",
      "Local",
      3200,
      3500,
      3500
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Onion",
      "Local",
      2000,
      4000,
      5500
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Onion",
      "Large",
      2000,
      2600,
      3200
    ]
  ],
  "Ladies Finger": [
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Ladies Finger",
      "Medium",
      1500,
      2000,
      2500
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Ladies Finger",
      "Local",
      1000,
      2700,
      3700
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Ladies Finger",
      "Local",
      1800,
      2100,
      2400
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Ladies Finger",
      "Local",
      3200,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Ladies Finger",
      "Medium",
      4000,
      4250,
      4500
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Ladies Finger",
      "Local",
      2600,
      3000,
      3200
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Ladies Finger",
      "Local",
      1500,
      2000,
      2500
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Ladies Finger",
      "Local",
      1900,
      2000,
      2200
    ],
    [
      "2026-12-15",
      "Nanjangud APMC",
      "Mysuru",
      "Ladies Finger",
      "Local",
      2380,
      2777,
      3333
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Ladies Finger",
      "Large",
      3000,
      3500,
      4000
    ]
  ],
  "Paddy(Common)": [
    [
      "2026-12-15",
      "Sindhanur APMC",
      "Raichur",
      "Sona Masuri New",
      "Local",
      2250,
      2260,
      2260
    ],
    [
      "2026-12-15",
      "Shikaripura APMC",
      "Shivamogga",
      "Paddy",
      "FAQ",
      2490,
      3595,
      3900
    ],
    [
      "2026-12-15",
      "Mudigere APMC",
      "Chikkamagaluru",
      "Sanna Bhatta",
      "Local",
      2400,
      2400,
      2400
    ],
    [
      "2026-12-15",
      "Bhadravathi APMC",
      "Shivamogga",
      "Paddy Medium",
      "Local",
      1750,
      1750,
      3500
    ],
    [
      "2026-12-15",
      "Manvi APMC",
      "Raichur",
      "Sona Masuri (OLD)",
      "Non-FAQ",
      2550,
      3283,
      3857
    ],
    [
      "2026-12-15",
      "APMC THIRTHAHALLI",
      "Shivamogga",
      "I.R. 64",
      "Local",
      2819,
      2819,
      2819
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Paddy Medium",
      "Local",
      2500,
      2500,
      2500
    ],
    [
      "2026-12-15",
      "Maski APMC",
      "Raichur",
      "Paddy",
      "FAQ",
      3300,
      3300,
      3300
    ],
    [
      "2026-12-15",
      "Yarahalli APMC",
      "Mysuru",
      "Paddy Medium",
      "Grade Range-1",
      3000,
      3000,
      3900
    ],
    [
      "2026-12-15",
      "Sindhanur APMC",
      "Raichur",
      "Paddy RNR Old",
      "Local",
      2950,
      3600,
      4600
    ],
    [
      "2026-12-15",
      "Ranebennur APMC",
      "Haveri",
      "Paddy",
      "FAQ",
      2500,
      2500,
      2500
    ],
    [
      "2026-12-15",
      "H.B. Halli APMC",
      "Vijayanagara",
      "Sona Mahsuri",
      "FAQ",
      3270,
      3650,
      4300
    ],
    [
      "2026-12-15",
      "Kampli APMC",
      "Bellary",
      "Paddy",
      "Local",
      2600,
      2900,
      3200
    ],
    [
      "2026-12-15",
      "Harihara APMC",
      "Davangere",
      "Paddy RNR new",
      "Non-FAQ",
      3600,
      3725,
      3850
    ],
    [
      "2026-12-15",
      "Gangavathi APMC",
      "Koppal",
      "Sona Masuri New",
      "Local",
      2600,
      3067,
      3440
    ],
    [
      "2026-12-15",
      "Gangavathi APMC",
      "Koppal",
      "Paddy RNR new",
      "Local",
      3500,
      3813,
      4133
    ],
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Paddy",
      "Local",
      2130,
      2130,
      2300
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Paddy Medium",
      "Local",
      2800,
      3605,
      3819
    ],
    [
      "2026-12-15",
      "Raichur APMC",
      "Raichur",
      "Sona Mahsuri",
      "FAQ",
      2496,
      3590,
      3891
    ],
    [
      "2026-12-15",
      "Channagiri APMC",
      "Davangere",
      "Paddy",
      "Grade Range-1",
      4060,
      4113,
      4150
    ],
    [
      "2026-12-15",
      "Haliyala APMC",
      "Uttara Kannada",
      "Paddy Medium",
      "Local",
      2800,
      3000,
      3000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Paddy Medium",
      "Local",
      2300,
      2800,
      5600
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Paddy Medium",
      "FAQ",
      2700,
      3300,
      3900
    ]
  ],
  "Red gram/Arhar/Tur(whole)": [
    [
      "2026-12-15",
      "Raichur APMC",
      "Raichur",
      "Red",
      "FAQ",
      8109,
      9741,
      10206
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Arhar (Whole)",
      "Non-FAQ",
      2565,
      7080,
      8389
    ],
    [
      "2026-12-15",
      "Vijayapura APMC",
      "Vijayapura",
      "Arhar (Whole)",
      "Local",
      3158,
      9554,
      9956
    ],
    [
      "2026-12-15",
      "Hungund APMC",
      "Bagalkot",
      "Arhar (Whole)",
      "FAQ",
      9500,
      9700,
      9850
    ],
    [
      "2026-12-15",
      "Indi APMC",
      "Vijayapura",
      "Arhar (Whole)",
      "Non-FAQ",
      9000,
      9300,
      9500
    ],
    [
      "2026-12-15",
      "Talikot APMC",
      "Vijayapura",
      "Arhar (Whole)",
      "FAQ",
      8500,
      9586,
      10135
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Arhar (Whole)",
      "FAQ",
      6612,
      8154,
      8739
    ],
    [
      "2026-12-15",
      "Lingasugur APMC",
      "Raichur",
      "Arhar (Whole)",
      "Non-FAQ",
      9500,
      9750,
      10000
    ],
    [
      "2026-12-15",
      "Bagalkot APMC",
      "Bagalkot",
      "Arhar (Whole)",
      "Local",
      4600,
      9117,
      9869
    ],
    [
      "2026-12-15",
      "Kustagi APMC",
      "Koppal",
      "Red",
      "FAQ",
      9650,
      9650,
      9650
    ],
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Arhar (Whole)",
      "FAQ",
      9100,
      9400,
      9640
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Arhar (Whole)",
      "Local",
      8000,
      9708,
      10422
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Arhar (Whole)",
      "Non-FAQ",
      2321,
      9308,
      9899
    ],
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Arhar (Whole)",
      "Local",
      8111,
      8861,
      8981
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Arhar (Whole)",
      "Non-FAQ",
      7474,
      9594,
      10219
    ]
  ],
  "Apple": [
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Kasmir/Shimla - II",
      "Medium",
      17360,
      17360,
      17360
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Apple",
      "Large",
      11000,
      15000,
      18000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Apple",
      "Local",
      6000,
      8000,
      10000
    ]
  ],
  "Orange": [
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Nagpuri",
      "Medium",
      6000,
      6500,
      7000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Nagpuri",
      "Large",
      3200,
      3800,
      4200
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Nagpuri",
      "Local",
      3000,
      3500,
      4000
    ]
  ],
  "Mango": [
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Other",
      "Medium",
      7500,
      7500,
      7500
    ]
  ],
  "Pineapple": [
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Pine Apple",
      "Medium",
      2560,
      2560,
      2560
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Pine Apple",
      "Local",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Pine Apple",
      "Local",
      2000,
      2500,
      3000
    ]
  ],
  "Papaya": [
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Papaya",
      "Medium",
      2080,
      2080,
      2080
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Papaya",
      "Local",
      500,
      800,
      1000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Papaya",
      "Local",
      1000,
      1200,
      1400
    ]
  ],
  "Groundnut": [
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Natte",
      "Local",
      5261,
      7272,
      9990
    ],
    [
      "2026-12-15",
      "Raichur APMC",
      "Raichur",
      "Shelled (Bunch)",
      "Grade Range-1",
      7325,
      7975,
      7975
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Balli/Habbu",
      "Non-FAQ",
      3815,
      5219,
      8330
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Gejje",
      "FAQ",
      5009,
      6233,
      7369
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Gejje",
      "Local",
      4611,
      6741,
      8700
    ]
  ],
  "Foxtail Millet(Navane)": [
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Navane Hybrid",
      "Local",
      4502,
      4509,
      4517
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Other",
      "Medium",
      4929,
      4929,
      4929
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Other",
      "Medium",
      6000,
      6250,
      6500
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Navane Hybrid",
      "Small",
      5009,
      5109,
      5209
    ],
    [
      "2026-12-15",
      "Kanakagiri APMC",
      "Koppal",
      "Other",
      "Small",
      4200,
      4200,
      4200
    ]
  ],
  "Wheat": [
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Mill Quality",
      "FAQ",
      3550,
      5500,
      5932
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Medium",
      "Local",
      2400,
      2400,
      2400
    ],
    [
      "2026-12-15",
      "Talikot APMC",
      "Vijayapura",
      "Local",
      "FAQ",
      3509,
      3509,
      3509
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "White",
      "FAQ",
      2609,
      2794,
      3569
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Red",
      "Non-FAQ",
      2500,
      3200,
      3575
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Local",
      "FAQ",
      4800,
      5000,
      5200
    ]
  ],
  "Soyabean": [
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Soyabeen",
      "FAQ",
      7250,
      7350,
      7520
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Soyabeen",
      "Non-FAQ",
      5279,
      5791,
      7459
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Soyabeen",
      "Local",
      5700,
      7347,
      7410
    ],
    [
      "2026-12-15",
      "Bailahongal APMC",
      "Belagavi",
      "Soyabeen",
      "Local",
      5600,
      7202,
      7360
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Soyabeen",
      "FAQ",
      8500,
      8750,
      9000
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Yellow",
      "Non-FAQ",
      7111,
      7391,
      7526
    ],
    [
      "2026-12-15",
      "Haveri APMC",
      "Haveri",
      "Soyabeen",
      "FAQ",
      7500,
      7500,
      7500
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Soyabeen",
      "Non-FAQ",
      6200,
      7000,
      7400
    ]
  ],
  "Maize": [
    [
      "2026-12-15",
      "Channagiri APMC",
      "Davangere",
      "Local",
      "Grade Range-1",
      2900,
      2900,
      2900
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Local",
      "FAQ",
      3100,
      3150,
      3200
    ],
    [
      "2026-12-15",
      "Rona APMC",
      "Gadag",
      "Hybrid/Local",
      "Non-FAQ",
      3000,
      3081,
      3105
    ],
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Hybrid/Local",
      "Local",
      2828,
      3117,
      3220
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Local",
      "FAQ",
      1897,
      2795,
      3000
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Local",
      "Local",
      3051,
      3051,
      3051
    ],
    [
      "2026-12-15",
      "Holalkere APMC",
      "Chitradurga",
      "Yellow",
      "Local",
      2900,
      2951,
      3000
    ],
    [
      "2026-12-15",
      "Kustagi APMC",
      "Koppal",
      "Hybrid/Local",
      "FAQ",
      2800,
      3068,
      3131
    ],
    [
      "2026-12-15",
      "H.B. Halli APMC",
      "Vijayanagara",
      "Hybrid/Local",
      "FAQ",
      2800,
      2900,
      3000
    ],
    [
      "2026-12-15",
      "Periyapatna APMC",
      "Mysuru",
      "Hybrid/Local",
      "FAQ",
      2600,
      2600,
      2600
    ],
    [
      "2026-12-15",
      "Vijayapura APMC",
      "Vijayapura",
      "Hybrid/Local",
      "Local",
      2886,
      2975,
      3133
    ],
    [
      "2026-12-15",
      "HarappanaHalli APMC",
      "Davangere",
      "Hybrid/Local",
      "FAQ",
      3000,
      3018,
      3091
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Local",
      "Local",
      3006,
      3155,
      3224
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Local",
      "Non-FAQ",
      2802,
      3061,
      3160
    ],
    [
      "2026-12-15",
      "Ranebennur APMC",
      "Haveri",
      "Local",
      "FAQ",
      3000,
      3140,
      3280
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Hybrid/Local",
      "FAQ",
      3400,
      3500,
      3600
    ],
    [
      "2026-12-15",
      "Bagalkot APMC",
      "Bagalkot",
      "Hybrid/Local",
      "Local",
      3003,
      3063,
      3096
    ],
    [
      "2026-12-15",
      "Shikaripura APMC",
      "Shivamogga",
      "Local",
      "FAQ",
      2800,
      2936,
      3300
    ],
    [
      "2026-12-15",
      "Challakere APMC",
      "Chitradurga",
      "Yellow",
      "Local",
      2800,
      3153,
      3208
    ],
    [
      "2026-12-15",
      "Bhadravathi APMC",
      "Shivamogga",
      "Local",
      "Local",
      2400,
      3200,
      3200
    ],
    [
      "2026-12-15",
      "Haliyala APMC",
      "Uttara Kannada",
      "Hybrid/Local",
      "Local",
      2900,
      3000,
      3000
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Local",
      "Non-FAQ",
      2165,
      2393,
      2850
    ],
    [
      "2026-12-15",
      "Haveri APMC",
      "Haveri",
      "Local",
      "FAQ",
      3020,
      3060,
      3250
    ]
  ],
  "Cowpea(Lobia/Karamani)": [
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Cowpea (Whole)",
      "Medium",
      6209,
      8250,
      8930
    ],
    [
      "2026-12-15",
      "Kustagi APMC",
      "Koppal",
      "Cowpea (Whole)",
      "Medium",
      10800,
      10800,
      10800
    ],
    [
      "2026-12-15",
      "Bagalkot APMC",
      "Bagalkot",
      "Cowpea (Whole)",
      "Local",
      7000,
      7000,
      7000
    ]
  ],
  "Bengal Gram(Gram)(Whole)": [
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Average (Whole)",
      "FAQ",
      5600,
      7244,
      8109
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Average (Whole)",
      "FAQ",
      8800,
      9150,
      9500
    ],
    [
      "2026-12-15",
      "Hungund APMC",
      "Bagalkot",
      "Jawari/Local",
      "FAQ",
      7800,
      7800,
      7800
    ],
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Average (Whole)",
      "FAQ",
      5950,
      7000,
      7250
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Jawari/Local",
      "Non-FAQ",
      6389,
      6818,
      7289
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Jawari/Local",
      "Non-FAQ",
      6509,
      7348,
      7689
    ],
    [
      "2026-12-15",
      "Gundlupet APMC",
      "Chamarajanagar",
      "Jawari/Local",
      "Local",
      7000,
      7000,
      7000
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Jawari/Local",
      "Local",
      4055,
      7115,
      7539
    ]
  ],
  "Copra": [
    [
      "2026-12-15",
      "Belthangdi APMC",
      "Dakshina Kannada",
      "Medium",
      "Local",
      9000,
      12000,
      17000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Copra",
      "Local",
      6063,
      7810,
      7810
    ],
    [
      "2026-12-15",
      "Mangaluru APMC",
      "Dakshina Kannada",
      "Milling Copra",
      "Local",
      10000,
      12000,
      15000
    ],
    [
      "2026-12-15",
      "Bantwala APMC",
      "Dakshina Kannada",
      "Other",
      "Local",
      10000,
      13200,
      15000
    ]
  ],
  "Gur(Jaggery)": [
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Other",
      "Local",
      4400,
      4600,
      4800
    ],
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Kurikatu",
      "Local",
      4300,
      4700,
      4800
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Mudde",
      "Medium",
      6200,
      6300,
      6400
    ],
    [
      "2026-12-15",
      "Vijayapura APMC",
      "Vijayapura",
      "Achhu",
      "Local",
      4439,
      4444,
      4450
    ],
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Yellow",
      "Local",
      4800,
      4920,
      5150
    ],
    [
      "2026-12-15",
      "Bhadravathi APMC",
      "Shivamogga",
      "Other",
      "Local",
      4150,
      4800,
      4800
    ],
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Achhu",
      "Local",
      4700,
      4850,
      5100
    ],
    [
      "2026-12-15",
      "Pandavapura APMC",
      "Mandya",
      "Kurikatu",
      "Local",
      4300,
      4300,
      4300
    ]
  ],
  "Tender Coconut": [
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Tender Coconut",
      "Local",
      18000,
      20000,
      25000
    ],
    [
      "2026-12-15",
      "Yarahalli APMC",
      "Mysuru",
      "Tender Coconut",
      "Grade Range-1",
      20000,
      20000,
      20000
    ],
    [
      "2026-12-15",
      "Pandavapura APMC",
      "Mandya",
      "Tender Coconut",
      "Local",
      22000,
      23000,
      24000
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Tender Coconut",
      "Local",
      20000,
      20000,
      20000
    ]
  ],
  "Cauliflower": [
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Local",
      "Local",
      800,
      1000,
      1300
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Cauliflower",
      "Local",
      2300,
      2700,
      2900
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Cauliflower",
      "Medium",
      1400,
      1750,
      2000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Cauliflower",
      "Medium",
      1600,
      1800,
      2000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Cauliflower",
      "Local",
      2000,
      2000,
      2000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Cauliflower",
      "Local",
      1600,
      2000,
      2400
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Cauliflower",
      "Local",
      700,
      1100,
      2000
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Local",
      "Large",
      3500,
      4000,
      4500
    ]
  ],
  "Chilly Capsicum": [
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Chilly Capsicum",
      "Local",
      1700,
      2000,
      2300
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Chilly Capsicum",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Chilly Capsicum",
      "Local",
      5000,
      6000,
      6500
    ]
  ],
  "Coconut": [
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Small",
      "Local",
      4412,
      4900,
      5450
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Small",
      "Local",
      15000,
      18000,
      20000
    ],
    [
      "2026-12-15",
      "Yarahalli APMC",
      "Mysuru",
      "Small",
      "Grade Range-1",
      20000,
      20000,
      20000
    ],
    [
      "2026-12-15",
      "K.R. Pet APMC",
      "Mandya",
      "Small",
      "Local",
      21000,
      21000,
      21000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Small",
      "Medium",
      20000,
      30000,
      40000
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Small",
      "Local",
      14000,
      23000,
      23000
    ],
    [
      "2026-12-15",
      "Hiriyur APMC",
      "Chitradurga",
      "Small",
      "Small",
      22000,
      22000,
      22000
    ],
    [
      "2026-12-15",
      "Belthangdi APMC",
      "Dakshina Kannada",
      "Small",
      "Local",
      26000,
      38000,
      50000
    ],
    [
      "2026-12-15",
      "Harihara APMC",
      "Davangere",
      "Small",
      "Small",
      20000,
      20000,
      20000
    ]
  ],
  "Alasande Gram": [
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Alasande Gram",
      "Small",
      7089,
      11219,
      11430
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Alasande Gram",
      "Local",
      5369,
      6005,
      6179
    ],
    [
      "2026-12-15",
      "Rona APMC",
      "Gadag",
      "Alasande Gram",
      "Small",
      10651,
      10772,
      10851
    ],
    [
      "2026-12-15",
      "Gundlupet APMC",
      "Chamarajanagar",
      "Alasande Gram",
      "Local",
      10000,
      10000,
      10000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Alasande Gram",
      "Medium",
      11000,
      11500,
      12000
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Alasande Gram",
      "Small",
      7702,
      10622,
      11389
    ]
  ],
  "Potato": [
    [
      "2026-12-15",
      "Udupi APMC",
      "Udupi",
      "Potato",
      "Local",
      1000,
      1100,
      1200
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Potato",
      "Local",
      900,
      1200,
      2200
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Local",
      "Local",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Nanjangud APMC",
      "Mysuru",
      "Potato",
      "Local",
      3700,
      4166,
      4666
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Potato",
      "Local",
      1800,
      2200,
      2600
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Local",
      "Medium",
      2000,
      2300,
      2600
    ],
    [
      "2026-12-15",
      "Ranebennur APMC",
      "Haveri",
      "Other",
      "Medium",
      600,
      1200,
      1700
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Potato",
      "Local",
      1300,
      1500,
      1700
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Potato",
      "Medium",
      800,
      2300,
      4000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Local",
      "Medium",
      1600,
      2000,
      2600
    ]
  ],
  "Bajra(Pearl Millet/Cumbu)": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Hybrid",
      "FAQ",
      4500,
      4650,
      4800
    ],
    [
      "2026-12-15",
      "Bagalkot APMC",
      "Bagalkot",
      "Hybrid",
      "Local",
      2523,
      2973,
      3025
    ],
    [
      "2026-12-15",
      "Kustagi APMC",
      "Koppal",
      "Hybrid",
      "FAQ",
      3400,
      3400,
      3400
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Hybrid",
      "Non-FAQ",
      3129,
      3496,
      3869
    ],
    [
      "2026-12-15",
      "Rona APMC",
      "Gadag",
      "Hybrid",
      "Non-FAQ",
      2900,
      2900,
      2900
    ],
    [
      "2026-12-15",
      "Raichur APMC",
      "Raichur",
      "Local",
      "FAQ",
      3622,
      3622,
      3622
    ],
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Hybrid",
      "Local",
      3010,
      3137,
      3212
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Local",
      "Non-FAQ",
      3600,
      3600,
      3600
    ],
    [
      "2026-12-15",
      "Manvi APMC",
      "Raichur",
      "Other",
      "Non-FAQ",
      3400,
      3400,
      3400
    ]
  ],
  "Rice": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Dappa",
      "Medium",
      3300,
      3350,
      3400
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Fine",
      "Medium",
      8500,
      8750,
      9000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Medium",
      "Local",
      3050,
      4482,
      5800
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Broken Rice",
      "Local",
      2300,
      2300,
      2300
    ],
    [
      "2026-12-15",
      "Bhadravathi APMC",
      "Shivamogga",
      "Medium",
      "Local",
      2500,
      2500,
      2500
    ],
    [
      "2026-12-15",
      "Bantwala APMC",
      "Dakshina Kannada",
      "Other",
      "Local",
      2500,
      2900,
      3500
    ],
    [
      "2026-12-15",
      "Mandya APMC",
      "Mandya",
      "Jaya",
      "Local",
      2600,
      2600,
      2700
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "CR 1009 (Coarse) Boiled",
      "Small",
      4700,
      6500,
      7000
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Broken Rice",
      "Small",
      3000,
      4000,
      4500
    ],
    [
      "2026-12-15",
      "Kampli APMC",
      "Bellary",
      "Broken Rice",
      "Local",
      3100,
      3125,
      3150
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Medium",
      "Medium",
      6200,
      6550,
      6900
    ],
    [
      "2026-12-15",
      "Gangavathi APMC",
      "Koppal",
      "Other",
      "Local",
      2420,
      3428,
      4955
    ]
  ],
  "Red gram split/Arhar dal/Tur dal": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Arhar Dal(Tur)",
      "Medium",
      12000,
      14000,
      16000
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Arhar Dal(Tur)",
      "Medium",
      14612,
      14612,
      14612
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Arhar Dal(Tur)",
      "Local",
      13100,
      13100,
      13100
    ]
  ],
  "Green Gram Dal(Moong Dal)": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Green Gram Dal",
      "Medium",
      10500,
      11150,
      11800
    ]
  ],
  "Ridgeguard(Tori)": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Ridgeguard(Tori)",
      "Local",
      2500,
      2800,
      3000
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Ridgeguard(Tori)",
      "Local",
      2500,
      3200,
      4000
    ],
    [
      "2026-12-15",
      "Kadur APMC",
      "Chikkamagaluru",
      "Ridgeguard(Tori)",
      "Medium",
      2378,
      2378,
      2378
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Ridgeguard(Tori)",
      "Local",
      3000,
      4000,
      4400
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Ridgeguard(Tori)",
      "Local",
      4000,
      4500,
      5000
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Ridgeguard(Tori)",
      "Medium",
      1500,
      2000,
      2400
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Ridgeguard(Tori)",
      "Local",
      1000,
      2600,
      3900
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Ridgeguard(Tori)",
      "Local",
      1500,
      2000,
      2500
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Ridgeguard(Tori)",
      "Local",
      2800,
      3000,
      3000
    ]
  ],
  "Guava": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Guava",
      "Local",
      2000,
      2500,
      3000
    ]
  ],
  "Borehannu": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Borehannu",
      "Local",
      1000,
      1800,
      2000
    ]
  ],
  "Elephant Yam(Suran)/Amorphophallus": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Elephant Yam (Suran)",
      "Local",
      3600,
      3800,
      4000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Elephant Yam (Suran)",
      "Local",
      900,
      2200,
      3600
    ]
  ],
  "Ragi(Finger Millet)": [
    [
      "2026-12-15",
      "HarappanaHalli APMC",
      "Davangere",
      "Local",
      "FAQ",
      3100,
      3188,
      3198
    ],
    [
      "2026-12-15",
      "Periyapatna APMC",
      "Mysuru",
      "Local",
      "FAQ",
      3400,
      3400,
      3400
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Fine",
      "FAQ",
      4500,
      4650,
      4800
    ],
    [
      "2026-12-15",
      "H.B. Halli APMC",
      "Vijayanagara",
      "Feeds (Poultry Quality)",
      "FAQ",
      3100,
      3100,
      3100
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Local",
      "FAQ",
      3300,
      3300,
      3300
    ],
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Feeds (Poultry Quality)",
      "Local",
      2736,
      3297,
      3497
    ],
    [
      "2026-12-15",
      "Channagiri APMC",
      "Davangere",
      "Local",
      "Grade Range-1",
      3000,
      3000,
      3000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Local",
      "Local",
      2856,
      3254,
      3451
    ],
    [
      "2026-12-15",
      "Ranebennur APMC",
      "Haveri",
      "Local",
      "FAQ",
      3175,
      3189,
      3200
    ]
  ],
  "Water Melon": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Water Melon",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Water Melon",
      "Medium",
      1920,
      2000,
      2100
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Water Melon",
      "Local",
      800,
      1000,
      1200
    ]
  ],
  "Bitter gourd": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Bitter Gourd",
      "Local",
      900,
      2000,
      3200
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Bitter Gourd",
      "Local",
      4000,
      4500,
      5000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Bitter Gourd",
      "Medium",
      3500,
      3800,
      4000
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Bitter Gourd",
      "Local",
      3500,
      3800,
      4000
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Bitter Gourd",
      "Large",
      3500,
      4000,
      4500
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Bitter Gourd",
      "Local",
      3300,
      3700,
      4100
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Bitter Gourd",
      "Medium",
      3000,
      3200,
      3500
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Bitter Gourd",
      "Local",
      2000,
      2300,
      2500
    ]
  ],
  "Green Avare(W)": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Green Avare (W)",
      "Local",
      1000,
      2500,
      3500
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Green Avare (W)",
      "Local",
      4200,
      4600,
      5000
    ]
  ],
  "Seemebadnekai": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Seemebadanekai",
      "Local",
      800,
      1800,
      2800
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Seemebadanekai",
      "Local",
      2000,
      2200,
      2500
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Seemebadanekai",
      "Local",
      1200,
      1300,
      1400
    ]
  ],
  "Karbuja(Musk Melon)": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Karbhuja",
      "Local",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Karbhuja",
      "Local",
      1000,
      1200,
      1400
    ]
  ],
  "Bunch Beans": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Bunch Beans",
      "Local",
      700,
      1400,
      2800
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Bunch Beans",
      "Local",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Bunch Beans",
      "Local",
      4200,
      4800,
      5000
    ]
  ],
  "Beans": [
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Beans (Whole)",
      "Local",
      5000,
      5500,
      6000
    ],
    [
      "2026-12-15",
      "Malur APMC",
      "Kolar",
      "Beans (Whole)",
      "Local",
      2800,
      3620,
      4000
    ],
    [
      "2026-12-15",
      "Hospet APMC",
      "Vijayanagara",
      "Beans (Whole)",
      "Local",
      2500,
      2500,
      2500
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Beans (Whole)",
      "Local",
      1000,
      2800,
      3800
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Beans (Whole)",
      "Medium",
      3000,
      3200,
      3300
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Beans (Whole)",
      "Local",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Kadur APMC",
      "Chikkamagaluru",
      "Beans (Whole)",
      "Medium",
      2775,
      2775,
      2776
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Beans (Whole)",
      "Large",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Beans (Whole)",
      "Local",
      2600,
      3300,
      4000
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Beans (Whole)",
      "Local",
      2500,
      3000,
      4000
    ],
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Beans (Whole)",
      "Medium",
      3000,
      3300,
      3500
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Beans (Whole)",
      "Local",
      4000,
      4400,
      5000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Beans (Whole)",
      "Local",
      3800,
      4200,
      4800
    ]
  ],
  "Sweet Pumpkin": [
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Sweet Pumpkin",
      "Local",
      1000,
      1300,
      1600
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Sweet Pumpkin",
      "Local",
      500,
      800,
      1300
    ]
  ],
  "Thondekai": [
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Thondekai",
      "Local",
      5000,
      5500,
      6000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Thondekai",
      "Local",
      2400,
      2600,
      2800
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Thondekai",
      "Local",
      1000,
      2400,
      3700
    ]
  ],
  "Grapes": [
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Black",
      "Medium",
      7440,
      7440,
      7440
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Espani",
      "Local",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Black",
      "Local",
      4000,
      5000,
      6000
    ]
  ],
  "Black pepper": [
    [
      "2026-12-15",
      "Bantwala APMC",
      "Dakshina Kannada",
      "Black Pepper",
      "Local",
      30000,
      35500,
      40000
    ],
    [
      "2026-12-15",
      "Puttur APMC",
      "Dakshina Kannada",
      "Black Pepper",
      "Local",
      35000,
      54000,
      73000
    ],
    [
      "2026-12-15",
      "Mudigere APMC",
      "Chikkamagaluru",
      "Black Pepper",
      "Local",
      35200,
      35200,
      35200
    ],
    [
      "2026-12-15",
      "Sulya APMC",
      "Dakshina Kannada",
      "Black Pepper",
      "Local",
      35000,
      56000,
      74000
    ],
    [
      "2026-12-15",
      "Sirsi APMC",
      "Uttara Kannada",
      "Black Pepper",
      "Local",
      70699,
      73556,
      75863
    ],
    [
      "2026-12-15",
      "Yellapur APMC",
      "Uttara Kannada",
      "Other",
      "Local",
      66666,
      66666,
      68399
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Other",
      "Medium",
      73010,
      73458,
      73458
    ],
    [
      "2026-12-15",
      "Siddapur APMC",
      "Uttara Kannada",
      "Black Pepper",
      "Small",
      52289,
      72399,
      73299
    ],
    [
      "2026-12-15",
      "APMC THIRTHAHALLI",
      "Shivamogga",
      "Other",
      "Local",
      28000,
      30016,
      30172
    ]
  ],
  "Jowar(Sorghum)": [
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Jowar ( White)",
      "FAQ",
      2444,
      4475,
      7021
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Jowar ( White)",
      "Non-FAQ",
      3460,
      3460,
      3460
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Hybrid",
      "Non-FAQ",
      3000,
      7000,
      9000
    ],
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Jowar ( White)",
      "Local",
      2159,
      7039,
      8227
    ],
    [
      "2026-12-15",
      "Ballari APMC",
      "Bellary",
      "Yellow",
      "Non-FAQ",
      2670,
      3258,
      3372
    ],
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Jowar ( White)",
      "FAQ",
      3150,
      3150,
      3200
    ],
    [
      "2026-12-15",
      "Kottur APMC",
      "Vijayanagara",
      "Jowar Hybrid",
      "Local",
      2768,
      2995,
      3371
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Jowar ( White)",
      "Non-FAQ",
      3400,
      5500,
      6000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Jowar ( White)",
      "FAQ",
      5200,
      5500,
      5800
    ]
  ],
  "Sajje": [
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Sajje",
      "Medium",
      2000,
      2320,
      2400
    ]
  ],
  "Capsicum": [
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Capsicum",
      "Local",
      1300,
      2000,
      2300
    ],
    [
      "2026-12-15",
      "Belgaum APMC",
      "Belagavi",
      "Capsicum",
      "Large",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Capsicum",
      "Local",
      1500,
      2000,
      3000
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Capsicum",
      "Local",
      4000,
      4500,
      5000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Capsicum",
      "Local",
      1500,
      4200,
      5500
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Capsicum",
      "Medium",
      2500,
      3000,
      3500
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Capsicum",
      "Local",
      4000,
      4400,
      5000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Capsicum",
      "Local",
      4000,
      4400,
      4600
    ]
  ],
  "Raddish": [
    [
      "2026-12-15",
      "Nanjangud APMC",
      "Mysuru",
      "Raddish",
      "Local",
      3700,
      4166,
      4666
    ],
    [
      "2026-12-15",
      "Chamarajanagar APMC",
      "Chamarajanagar",
      "Raddish",
      "Local",
      1000,
      1300,
      1600
    ],
    [
      "2026-12-15",
      "Chintamani APMC",
      "Chikkaballapur",
      "Raddish",
      "Local",
      1000,
      1500,
      2000
    ],
    [
      "2026-12-15",
      "Bangarpet APMC",
      "Kolar",
      "Raddish",
      "Local",
      1000,
      1000,
      1500
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Raddish",
      "Local",
      1600,
      2000,
      2200
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Raddish",
      "Local",
      2200,
      2400,
      2600
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Raddish",
      "Local",
      700,
      1200,
      2400
    ],
    [
      "2026-12-15",
      "Kadur APMC",
      "Chikkamagaluru",
      "Raddish",
      "Medium",
      2082,
      2082,
      2082
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Raddish",
      "Local",
      1400,
      2000,
      2400
    ]
  ],
  "Corriander seed": [
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Coriander Seed",
      "Small",
      15118,
      15118,
      15118
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Coriander Seed",
      "Medium",
      20000,
      21000,
      22000
    ]
  ],
  "Turmeric": [
    [
      "2026-12-15",
      "Gundlupet APMC",
      "Chamarajanagar",
      "Local",
      "Local",
      18800,
      18800,
      18800
    ]
  ],
  "Snakeguard": [
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Snakeguard",
      "Local",
      1000,
      1200,
      1600
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Snakeguard",
      "Local",
      1800,
      2000,
      2200
    ]
  ],
  "Peas Wet": [
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Peas Wet",
      "Local",
      4400,
      5000,
      5200
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Peas Wet",
      "Local",
      3600,
      3800,
      4000
    ]
  ],
  "Green Gram(Moong)(Whole)": [
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Green (Whole)",
      "Local",
      2015,
      7886,
      8860
    ],
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "Green (Whole)",
      "Non-FAQ",
      6500,
      8000,
      9000
    ],
    [
      "2026-12-15",
      "Basava Kalayana APMC",
      "Bidar",
      "Green (Whole)",
      "FAQ",
      7820,
      7820,
      8011
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Green (Whole)",
      "Non-FAQ",
      2025,
      6424,
      8769
    ],
    [
      "2026-12-15",
      "Bidar APMC",
      "Bidar",
      "Local",
      "Non-FAQ",
      5111,
      7971,
      10151
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Green (Whole)",
      "FAQ",
      4750,
      8470,
      9290
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Green (Whole)",
      "FAQ",
      9000,
      10500,
      12000
    ]
  ],
  "Ginger(Green)": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Green Ginger",
      "Medium",
      3300,
      3500,
      4100
    ],
    [
      "2026-12-15",
      "Yarahalli APMC",
      "Mysuru",
      "Green Ginger",
      "Grade Range-1",
      2000,
      2000,
      2200
    ],
    [
      "2026-12-15",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Green Ginger",
      "Medium",
      4000,
      4500,
      5000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Green Ginger",
      "Local",
      11000,
      12000,
      13000
    ],
    [
      "2026-12-15",
      "Periyapatna APMC",
      "Mysuru",
      "Green Ginger",
      "Medium",
      1400,
      1500,
      1600
    ],
    [
      "2026-12-15",
      "Ramanagara APMC",
      "Bengaluru South",
      "Green Ginger",
      "Local",
      6000,
      6500,
      7000
    ]
  ],
  "Barley(Jau)": [
    [
      "2026-12-05",
      "Mudhol APMC",
      "Bagalkot",
      "Local",
      "Non-FAQ",
      6200,
      6200,
      6200
    ]
  ],
  "Avare Dal": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Avare (Whole)",
      "Medium",
      9000,
      9500,
      10000
    ]
  ],
  "Bengal Gram Dal(Chana Dal)": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Bengal Gram Dal",
      "Medium",
      9400,
      10100,
      10800
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Bengal Gram Dal",
      "Medium",
      9116,
      9116,
      9116
    ]
  ],
  "Lint": [
    [
      "2026-12-15",
      "Soundati APMC",
      "Belagavi",
      "Other",
      "Local",
      15400,
      15400,
      15400
    ],
    [
      "2026-12-15",
      "Rona APMC",
      "Gadag",
      "Jaydhar",
      "Small",
      17500,
      17500,
      17500
    ]
  ],
  "Cotton Seed": [
    [
      "2026-08-11",
      "Ranebennur APMC",
      "Haveri",
      "Cotton Seed",
      "Medium",
      3987,
      3987,
      3987
    ]
  ],
  "Dry Grapes": [
    [
      "2026-12-15",
      "Vijayapura APMC",
      "Vijayapura",
      "Dry Grapes",
      "Local",
      7000,
      23600,
      33000
    ]
  ],
  "Sheep": [
    [
      "2026-12-14",
      "Gauribidanur APMC",
      "Chikkaballapur",
      "Sheep Medium",
      "Medium",
      8000,
      9000,
      10000
    ]
  ],
  "Castor Seed": [
    [
      "2026-12-14",
      "Koppal APMC",
      "Koppal",
      "Castor seed",
      "Small",
      7311,
      7311,
      7311
    ]
  ],
  "Soapnut(Antawala/Retha)": [
    [
      "2026-09-23",
      "Tumakuru APMC",
      "Tumakuru",
      "Medium",
      "Local",
      6500,
      7250,
      10200
    ]
  ],
  "Banana - Green": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Banana - Green",
      "Local",
      1600,
      2000,
      2400
    ]
  ],
  "Honge seed": [
    [
      "2026-09-10",
      "Arasikere APMC",
      "Hassan",
      "Honge Seed",
      "Medium",
      5000,
      5000,
      5000
    ]
  ],
  "Chrysanthemum(Loose)": [
    [
      "2026-12-10",
      "Chickkaballapura APMC",
      "Chikkaballapur",
      "Other",
      "Local",
      3000,
      6000,
      8000
    ]
  ],
  "Bullar": [
    [
      "2026-08-01",
      "Arasikere APMC",
      "Hassan",
      "Bullar-W",
      "Medium",
      5800,
      5800,
      5800
    ]
  ],
  "Goat": [
    [
      "2026-12-14",
      "Gauribidanur APMC",
      "Chikkaballapur",
      "Goat",
      "Medium",
      10000,
      11000,
      12000
    ]
  ],
  "She Buffalo": [
    [
      "2026-12-11",
      "Nippani APMC",
      "Belagavi",
      "She Baffelo",
      "Small",
      80000,
      81000,
      85000
    ]
  ],
  "Chapparad Avare": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Chapparada Avarekai",
      "Local",
      3300,
      3700,
      4000
    ]
  ],
  "Methi Seeds": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Methiseeds",
      "Medium",
      9500,
      11750,
      14000
    ]
  ],
  "Flowers-Others": [
    [
      "2026-12-03",
      "Doddaballapur APMC",
      "Bengaluru Rural",
      "Other",
      "Medium",
      4000,
      6000,
      8000
    ]
  ],
  "Chili Red": [
    [
      "2026-12-14",
      "Malur APMC",
      "Kolar",
      "Other",
      "Local",
      11000,
      12000,
      13000
    ]
  ],
  "Chikoos(Sapota)": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Sapota",
      "Local",
      2000,
      2500,
      3000
    ],
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Sapota",
      "Local",
      3000,
      3500,
      4000
    ]
  ],
  "Neem Seed": [
    [
      "2026-12-03",
      "Kustagi APMC",
      "Koppal",
      "Neem Seed",
      "Medium",
      1700,
      1700,
      1700
    ]
  ],
  "Rose(Loose))": [
    [
      "2026-12-10",
      "Chickkaballapura APMC",
      "Chikkaballapur",
      "Other",
      "Local",
      6000,
      9500,
      13000
    ]
  ],
  "Linseed": [
    [
      "2026-12-03",
      "Vijayapura APMC",
      "Vijayapura",
      "Other",
      "Local",
      4624,
      4967,
      5035
    ]
  ],
  "Coriander(Leaves)": [
    [
      "2026-12-14",
      "Gadag APMC",
      "Gadag",
      "Local",
      "Medium",
      15329,
      15329,
      15329
    ]
  ],
  "Bull": [
    [
      "2026-12-13",
      "Ramdurga APMC",
      "Belagavi",
      "Bull",
      "Medium",
      20000,
      20500,
      21000
    ]
  ],
  "White Pumpkin": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "White Pumpkin",
      "Local",
      1600,
      1700,
      1800
    ]
  ],
  "Tamarind Fruit": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Tamarind Fruit",
      "Medium",
      14000,
      16000,
      18000
    ]
  ],
  "Lime": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Lime",
      "Local",
      1000,
      2600,
      5400
    ],
    [
      "2026-12-15",
      "Shimoga APMC",
      "Shivamogga",
      "Lime",
      "Local",
      10000,
      11500,
      13000
    ]
  ],
  "Jack Fruit(Ripe)": [
    [
      "2026-08-05",
      "Gubbi APMC",
      "Tumakuru",
      "Jack Fruit",
      "Medium",
      2500,
      2500,
      3500
    ]
  ],
  "She Goat": [
    [
      "2026-08-30",
      "Ramdurga APMC",
      "Belagavi",
      "She Goat",
      "Medium",
      6000,
      9000,
      10500
    ]
  ],
  "Betal Leaves": [
    [
      "2026-09-18",
      "Ranebennur APMC",
      "Haveri",
      "Local",
      "Medium",
      3000,
      5000,
      6000
    ]
  ],
  "Mataki": [
    [
      "2026-12-14",
      "Gadag APMC",
      "Gadag",
      "Mataki (W)",
      "Medium",
      13115,
      13115,
      13115
    ]
  ],
  "Niger Seed(Ramtil)": [
    [
      "2026-10-13",
      "Ranebennur APMC",
      "Haveri",
      "Niger Seed",
      "FAQ",
      2600,
      2600,
      2600
    ]
  ],
  "Marigold(Calcutta)": [
    [
      "2026-12-10",
      "Chickkaballapura APMC",
      "Chikkaballapur",
      "Other",
      "Local",
      1000,
      2000,
      3000
    ]
  ],
  "Same/Savi": [
    [
      "2026-09-24",
      "Hosadurga APMC",
      "Chitradurga",
      "Same/Savi Local",
      "Medium",
      8200,
      8250,
      8300
    ]
  ],
  "Mustard": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Other",
      "FAQ",
      11500,
      12750,
      14000
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Other",
      "Non-FAQ",
      2909,
      2909,
      2909
    ]
  ],
  "Ashgourd": [
    [
      "2026-12-06",
      "Ramanagara APMC",
      "Bengaluru South",
      "Ashgourd",
      "Local",
      1600,
      2000,
      2400
    ]
  ],
  "Pomegranate": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Pomogranate",
      "Local",
      5000,
      6000,
      7000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Pomogranate",
      "Large",
      8000,
      10000,
      14000
    ],
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Pomogranate",
      "Medium",
      13400,
      16500,
      16750
    ]
  ],
  "Green Peas": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Green Peas",
      "Medium",
      5000,
      6000,
      7000
    ]
  ],
  "Sweet Potato": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Sweet Potato",
      "Local",
      800,
      1200,
      2100
    ],
    [
      "2026-12-15",
      "Udupi APMC",
      "Udupi",
      "Sweet Potato",
      "Local",
      3800,
      3900,
      4000
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Sweet Potato",
      "Local",
      3200,
      3600,
      3800
    ]
  ],
  "Duster Beans": [
    [
      "2026-09-19",
      "Arasikere APMC",
      "Hassan",
      "Other",
      "Medium",
      4500,
      5000,
      5000
    ]
  ],
  "Tamarind Seed": [
    [
      "2026-12-11",
      "Madhugiri APMC",
      "Tumakuru",
      "Tamarind Seed",
      "Local",
      5000,
      5200,
      5300
    ]
  ],
  "Chennangi Dal": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Chennangi Dal",
      "Medium",
      8000,
      8100,
      8200
    ]
  ],
  "Kulthi(Horse Gram)": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Horse gram (Whole)",
      "Medium",
      5800,
      6100,
      6400
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Horse gram (Whole)",
      "Medium",
      5244,
      5244,
      5244
    ],
    [
      "2026-12-15",
      "Laxmeshwar APMC",
      "Gadag",
      "Horse gram (Whole)",
      "Small",
      5159,
      5159,
      5159
    ]
  ],
  "Cowpea(Veg)": [
    [
      "2026-12-15",
      "Honnali APMC",
      "Davangere",
      "Cowpea (Veg)",
      "Medium",
      2700,
      3300,
      4000
    ]
  ],
  "Ox": [
    [
      "2026-12-13",
      "Ramdurga APMC",
      "Belagavi",
      "Ox",
      "Medium",
      35000,
      35000,
      35000
    ]
  ],
  "Ginger(Dry)": [
    [
      "2026-12-15",
      "Periyapatna APMC",
      "Mysuru",
      "Dry",
      "Medium",
      19300,
      19300,
      19300
    ],
    [
      "2026-12-15",
      "Gundlupet APMC",
      "Chamarajanagar",
      "Dry",
      "Local",
      25000,
      25000,
      25000
    ],
    [
      "2026-12-15",
      "Shikaripura APMC",
      "Shivamogga",
      "Dry",
      "FAQ",
      12454,
      12454,
      12454
    ]
  ],
  "Cashewnuts": [
    [
      "2026-09-24",
      "Bantwala APMC",
      "Dakshina Kannada",
      "Other",
      "Local",
      15000,
      16300,
      17000
    ],
    [
      "2026-09-24",
      "Belthangdi APMC",
      "Dakshina Kannada",
      "J.H.",
      "Local",
      11000,
      13500,
      14500
    ]
  ],
  "Seetapal": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Seethaphal",
      "Local",
      2000,
      2500,
      3000
    ]
  ],
  "Cow": [
    [
      "2026-12-11",
      "Nippani APMC",
      "Belagavi",
      "Cow",
      "Small",
      60000,
      60000,
      60000
    ]
  ],
  "Ground Nut Seed": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Ground Nut Seed",
      "Medium",
      15500,
      17000,
      18500
    ],
    [
      "2026-12-15",
      "Hiriyur APMC",
      "Chitradurga",
      "Ground Nut Seed",
      "Medium",
      13550,
      13550,
      13550
    ]
  ],
  "Alsandikai": [
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Alsandikai",
      "Local",
      2600,
      2800,
      3000
    ]
  ],
  "Ram": [
    [
      "2026-09-06",
      "Ramdurga APMC",
      "Belagavi",
      "Ram",
      "FAQ",
      10000,
      10000,
      10000
    ]
  ],
  "Sesamum(Sesame,Gingelly,Til)": [
    [
      "2026-12-15",
      "Kalaburagi APMC",
      "Kalaburagi",
      "White",
      "Non-FAQ",
      13000,
      15000,
      17100
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "White",
      "FAQ",
      18500,
      20750,
      23000
    ]
  ],
  "Black Gram Dal(Urd Dal)": [
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Black Gram Dal",
      "Medium",
      12500,
      14550,
      16600
    ],
    [
      "2026-12-15",
      "Gadag APMC",
      "Gadag",
      "Black Gram Dal",
      "Medium",
      16200,
      16200,
      16200
    ]
  ],
  "Mousambi(Sweet Lime)": [
    [
      "2026-12-15",
      "Davangere APMC",
      "Davangere",
      "Mousambi",
      "Local",
      3000,
      3500,
      4000
    ],
    [
      "2026-12-15",
      "Mysuru APMC",
      "Mysuru",
      "Mousambi",
      "Medium",
      5000,
      5200,
      5550
    ],
    [
      "2026-12-15",
      "Binny Mill (FF&V) Bengaluru APMC",
      "Bengaluru",
      "Mousambi",
      "Large",
      3000,
      3600,
      4000
    ]
  ],
  "Calf": [
    [
      "2026-11-30",
      "Chintamani APMC",
      "Chikkaballapur",
      "Other",
      "Local",
      25000,
      30000,
      35000
    ]
  ],
  "Dry Chillies": [
    [
      "2026-12-15",
      "APMC Hubballi",
      "Dharwad",
      "Kaddi",
      "Local",
      13300,
      23511,
      29000
    ],
    [
      "2026-12-15",
      "Bengaluru APMC",
      "Bengaluru",
      "Guntur",
      "Medium",
      28000,
      33500,
      39000
    ],
    [
      "2026-12-15",
      "Devadurga APMC",
      "Raichur",
      "Hybrid",
      "FAQ",
      16500,
      16500,
      16500
    ]
  ]
};
