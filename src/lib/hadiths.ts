// Daily Hadees — 30 authentic hadiths in Hindi, rotating by day of year.
// Sources are the standard collections (Sahih al-Bukhari, Sahih Muslim, Sunan).

export type Hadith = { text: string; source: string };

export const HADITHS: Hadith[] = [
  { text: "आमाल का दारोमदार नीयतों पर है, और हर शख़्स को वही मिलेगा जिसकी उसने नीयत की।", source: "Sahih al-Bukhari: 1" },
  { text: "तुम में से कोई शख़्स उस वक़्त तक (सच्चा) मोमिन नहीं हो सकता, जब तक वह अपने भाई के लिए वही पसंद न करे जो अपने लिए पसंद करता है।", source: "Sahih al-Bukhari: 13" },
  { text: "पाकीज़गी (तहारत) आधा ईमान है।", source: "Sahih Muslim: 223" },
  { text: "तुम में से बेहतरीन वह है जो क़ुरआन सीखे और सिखाए।", source: "Sahih al-Bukhari: 5027" },
  { text: "जो अल्लाह और आख़िरत के दिन पर ईमान रखता है, उसे चाहिए कि अच्छी बात कहे या ख़ामोश रहे।", source: "Sahih al-Bukhari: 6018" },
  { text: "अल्लाह नर्म है और नर्मी को हर चीज़ में पसंद करता है।", source: "Sahih al-Bukhari: 6927" },
  { text: "पहलवान वह नहीं जो कुश्ती में दूसरे को हरा दे; पहलवान वह है जो ग़ुस्से के वक़्त अपने नफ़्स पर क़ाबू रखे।", source: "Sahih al-Bukhari: 6114" },
  { text: "तुम जन्नत में उस वक़्त तक दाख़िल नहीं होगे जब तक ईमान न लाओ, और तुम ईमान वाले नहीं हो सकते जब तक एक दूसरे से मोहब्बत न करो।", source: "Sahih Muslim: 54" },
  { text: "जिसने रमज़ान के रोज़े ईमान और सवाब की उम्मीद से रखे, उसके पिछले गुनाह माफ़ कर दिए जाएँगे।", source: "Sahih al-Bukhari: 38" },
  { text: "तुम में से बेहतरीन वह है जो अपने घर वालों के लिए बेहतरीन है, और मैं तुम में से अपने घर वालों के लिए बेहतरीन हूँ।", source: "Sunan at-Tirmidhi: 3895" },
  { text: "सदक़ा माल को कम नहीं करता।", source: "Sahih Muslim: 2588" },
  { text: "जो अल्लाह के लिए मस्जिद बनाए, अल्लाह उसके लिए जन्नत में घर बनाएगा।", source: "Sahih al-Bukhari: 450" },
  { text: "क़यामत के दिन बंदे से सबसे पहले नमाज़ के बारे में सवाल किया जाएगा।", source: "Sunan an-Nasa'i: 465" },
  { text: "अल्लाह तुम्हारी शक्ल और माल को नहीं देखता, वह तुम्हारे दिलों और आमाल को देखता है।", source: "Sahih Muslim: 2564" },
  { text: "अल्लाह को सबसे पसंदीदा अमल वह है जो हमेशा किया जाए, चाहे वह छोटा ही क्यों न हो।", source: "Sahih al-Bukhari: 6464" },
  { text: "जो किसी को भलाई की तरफ़ रहनुमाई करे, उसे वही सवाब मिलेगा जो उस पर अमल करने वाले को मिलेगा।", source: "Sahih Muslim: 1893" },
  { text: "नर्मी जिस चीज़ में भी होती है, उसे ख़ूबसूरत बना देती है।", source: "Sahih Muslim: 2594" },
  { text: "वह मोमिन नहीं जो पेट भर कर खाए और उसका पड़ोसी भूखा रहे।", source: "al-Adab al-Mufrad: 112" },
  { text: "इल्म हासिल करना हर मुसलमान पर फ़र्ज़ है।", source: "Sunan Ibn Majah: 224" },
  { text: "जो किसी मोमिन की मुश्किल आसान करे, अल्लाह क़यामत के दिन उसकी मुश्किल आसान करेगा।", source: "Sahih Muslim: 2699" },
  { text: "अपने भाई के सामने मुस्कुराना भी सदक़ा है।", source: "Sunan at-Tirmidhi: 1956" },
  { text: "बेहतरीन ज़िक्र 'ला इलाहा इल्लल्लाह' है और बेहतरीन दुआ 'अलहम्दुलिल्लाह' है।", source: "Sunan at-Tirmidhi: 3383" },
  { text: "जो फ़ज्र की नमाज़ जमात के साथ पढ़े, वह अल्लाह की हिफ़ाज़त में है।", source: "Sahih Muslim: 657" },
  { text: "दो नेमतें हैं जिनमें अक्सर लोग घाटा खाते हैं: सेहत और फ़राग़त।", source: "Sahih al-Bukhari: 6412" },
  { text: "अल्लाह की रहमत उसके ग़ज़ब पर ग़ालिब है।", source: "Sahih al-Bukhari: 7404" },
  { text: "बेहतरीन सदक़ा (प्यासे को) पानी पिलाना है।", source: "Sunan an-Nasa'i: 3664" },
  { text: "जो अल्लाह के लिए एक दिन रोज़ा रखे, अल्लाह उसके चेहरे को जहन्नम से सत्तर साल दूर कर देगा।", source: "Sahih al-Bukhari: 2840" },
  { text: "हया ईमान का हिस्सा है।", source: "Sahih al-Bukhari: 24" },
  { text: "ईमान में सबसे कामिल वह मोमिन है जिसका अख़लाक़ सबसे बेहतरीन है।", source: "Sunan Abi Dawud: 4682" },
  { text: "जो दिन में सौ बार 'सुब्हानअल्लाहि व बिहम्दिही' कहे, उसके गुनाह माफ़ कर दिए जाएँगे, चाहे वह समुंदर की झाग के बराबर ही क्यों न हों।", source: "Sahih al-Bukhari: 6405" },
];

// One hadith per day — index by day of year (UTC date of the IST calendar day).
export function getDailyHadith(d: Date): Hadith {
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const day = Math.floor((d.getTime() - start) / 86400000);
  return HADITHS[day % HADITHS.length];
}
