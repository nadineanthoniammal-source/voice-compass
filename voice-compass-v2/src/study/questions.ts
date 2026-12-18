import type { Lang } from './lib';

/**
 * SAMPLE questions, not from any previous-year paper. Replace with verified ones.
 * `answer` is 0 for A, 1 for B, and so on. The app marks answers from this file only, never from the model.
 */
export interface Question {
  id: string; topic: string; answer: number;
  text: Partial<Record<Lang, { q: string; options: string[] }>> & { en: { q: string; options: string[] } };
}

export const QUESTIONS: Question[] = [
  { id: 's1', topic: 'Algebra', answer: 1, text: {
    en: { q: 'If x = 3, what is x² + 2x?', options: ['12', '15', '18', '9'] },
    hi: { q: 'यदि x = 3 हो, तो x² + 2x कितना है?', options: ['12', '15', '18', '9'] },
    bn: { q: 'x = 3 হলে, x² + 2x কত?', options: ['12', '15', '18', '9'] },
    ta: { q: "x = 3 எனில், x² + 2x எவ்வளவு?", options: ['12', '15', '18', '9'] },
    te: { q: "x = 3 అయితే, x² + 2x ఎంత?", options: ['12', '15', '18', '9'] } } },
  { id: 's2', topic: 'Fractions', answer: 2, text: {
    en: { q: 'What is 1/2 + 1/4?', options: ['2/6', '1/6', '3/4', '1/8'] },
    hi: { q: '1/2 + 1/4 कितना होता है?', options: ['2/6', '1/6', '3/4', '1/8'] },
    bn: { q: '1/2 + 1/4 কত?', options: ['2/6', '1/6', '3/4', '1/8'] },
    ta: { q: "1/2 + 1/4 எவ்வளவு?", options: ['2/6', '1/6', '3/4', '1/8'] },
    te: { q: "1/2 + 1/4 ఎంత?", options: ['2/6', '1/6', '3/4', '1/8'] } } },
  { id: 's3', topic: 'Solar system', answer: 0, text: {
    en: { q: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus', 'Earth', 'Mars'] },
    hi: { q: 'सूर्य के सबसे पास कौन सा ग्रह है?', options: ['बुध', 'शुक्र', 'पृथ्वी', 'मंगल'] },
    bn: { q: 'সূর্যের সবচেয়ে কাছের গ্রহ কোনটি?', options: ['বুধ', 'শুক্র', 'পৃথিবী', 'মঙ্গল'] },
    ta: { q: "சூரியனுக்கு மிக அருகில் உள்ள கோள் எது?", options: ["புதன்", "வெள்ளி", "பூமி", "செவ்வாய்"] },
    te: { q: "సూర్యునికి దగ్గరగా ఉన్న గ్రహం ఏది?", options: ["బుధుడు", "శుక్రుడు", "భూమి", "అంగారకుడు"] } } },
  { id: 's4', topic: 'Geography', answer: 3, text: {
    en: { q: 'What is the capital of West Bengal?', options: ['Patna', 'Ranchi', 'Guwahati', 'Kolkata'] },
    hi: { q: 'पश्चिम बंगाल की राजधानी क्या है?', options: ['पटना', 'राँची', 'गुवाहाटी', 'कोलकाता'] },
    bn: { q: 'পশ্চিমবঙ্গের রাজধানী কী?', options: ['পাটনা', 'রাঁচি', 'গুয়াহাটি', 'কলকাতা'] },
    ta: { q: "மேற்கு வங்காளத்தின் தலைநகரம் எது?", options: ["பாட்னா", "ராஞ்சி", "குவஹாத்தி", "கொல்கத்தா"] },
    te: { q: "పశ్చిమ బెంగాల్ రాజధాని ఏది?", options: ["పాట్నా", "రాంచీ", "గువాహటి", "కోల్‌కతా"] } } },
  { id: 's5', topic: 'Algebra', answer: 2, text: { en: { q: "If 2x + 5 = 17, what is x?", options: ["4", "5", "6", "11"] } } },
  { id: 's6', topic: 'Fractions', answer: 0, text: { en: { q: "What is 3/4 of 40?", options: ["30", "20", "32", "10"] } } },
  { id: 's7', topic: 'Solar system', answer: 1, text: { en: { q: "Which is the largest planet?", options: ["Saturn", "Jupiter", "Neptune", "Earth"] } } },
  { id: 's8', topic: 'Science', answer: 3, text: { en: { q: "What gas do plants take in for photosynthesis?", options: ["Oxygen", "Nitrogen", "Hydrogen", "Carbon dioxide"] } } },
  { id: 's9', topic: 'Geography', answer: 1, text: { en: { q: "Which river flows through Kolkata?", options: ["Yamuna", "Hooghly", "Godavari", "Narmada"] } } },
  { id: 's10', topic: 'History', answer: 2, text: { en: { q: "In which year did India become independent?", options: ["1942", "1945", "1947", "1950"] } } },
];
