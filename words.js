// TypeSpark word corpus + quotes
const COMMON_WORDS = [
  "the","be","of","and","a","to","in","he","have","it","that","for","they","i","with","as","not","on","she","at",
  "by","this","we","you","do","but","from","or","which","one","would","all","will","there","say","who","make","when","can","more",
  "if","no","man","out","other","so","what","time","up","go","about","than","into","could","state","only","new","year","some","take",
  "come","these","know","see","use","get","like","then","first","any","work","now","may","such","give","over","think","most","even","find",
  "day","also","after","way","many","must","look","before","great","back","through","long","where","much","should","well","people","down","own","just",
  "because","good","each","those","feel","seem","how","high","too","place","little","world","very","still","nation","hand","old","life","tell","write","become",
  "here","show","house","both","between","need","mean","call","develop","under","last","right","move","thing","general","school","never","same","another","begin",
  "while","number","part","turn","real","leave","might","want","point","form","off","child","few","small","since","against","ask","late","home","interest",
  "large","person","end","open","public","follow","during","present","without","again","hold","govern","around","possible","head","consider","word","program","problem","however",
  "lead","system","set","order","eye","plan","run","keep","face","fact","group","play","stand","increase","early","course","change","help","line","city",
  "put","close","case","force","meet","once","water","upon","war","grow","stop","far","sea","draw","left","late","power","green","stone","blue",
  "spark","focus","rhythm","quick","light","sharp","clean","flow","steady","craft","build","reach","clear","bright","swift","smooth","ready","sound","strong","fresh"
];

const PUNCT = [".", ",", "!", "?", ";", ":", "'", "-"];

const QUOTES = [
  "The only way to do great work is to love what you do. If you haven't found it yet, keep looking and don't settle.",
  "Success is not final, failure is not fatal: it is the courage to continue that counts in the end.",
  "The future belongs to those who believe in the beauty of their dreams and the work behind them.",
  "In the middle of difficulty lies opportunity, waiting quietly for the patient and the brave to find it.",
  "It always seems impossible until it is done, and then it looks easy to everyone who watched you do it.",
  "Do not watch the clock; do what it does and keep going no matter how slow the progress may feel.",
  "Quality is not an act, it is a habit formed by the small choices you make every single ordinary day.",
  "The best time to plant a tree was twenty years ago, and the second best time to plant one is right now.",
  "Simplicity is the ultimate sophistication, the quiet art of removing everything that does not need to be there.",
  "A person who never made a mistake never tried anything new, so go ahead and make a few good ones.",
  "Code is read far more often than it is written, so write it for the human who comes after you.",
  "The journey of a thousand miles begins beneath your feet with a single, deliberate, ordinary step forward."
];
