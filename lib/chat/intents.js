// Copyright (c) 2026 Gaurav Kumar Yadav. All Rights Reserved.
// Source: https://github.com/ggauravky/Dev-Portfolio
//
// Conversation layer (D-107). Runs before retrieval and answers small talk and
// unsafe input without a model call:
// - greetings, thanks, goodbyes, "ok", "who are you", "how are you"… with replies
//   that change when they repeat ("hii" → "hii again" → "still here")
// - stretched spellings ("hiii", "byee", "thanksss") and Hinglish greetings
// - abuse, self-harm, jailbreak and model questions, gibberish, other scripts
// - a greeting or thanks in front of a real question ("hi, what has he built?")
//   is stripped and the question goes on to retrieval
// - "tell me more" style follow-ups are recognised so the handler can use the
//   previous turn
// Replies are fixed English text written here; they state no facts about
// Gaurav beyond what the site says everywhere (his email is there).

import { STARTERS } from '../../src/components/chat/starters.js'
import { fixText } from './fuzzy.js'

// ── Normalising ───────────────────────────────────────────────────────────

/** "Hiiii!!" → "hi", "Thanksss a lot" → "thanks a lot", "byee" → "bye". */
export function normalise(text) {
    return String(text || '')
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[’`]/g, "'")
        .replace(/[^a-z0-9'\s]/g, ' ')
        .replace(/'/g, '')
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word.replace(/([a-z])\1+/g, '$1'))
        .join(' ')
}

// ── Phrase lists (written naturally; normalised at load) ──────────────────

const PHRASES = {
    farewell: ['bye', 'goodbye', 'good bye', 'bye bye', 'see you', 'see you later', 'see ya', 'cya', 'take care', 'good night',
        'gn', 'later', 'catch you later', 'thats all', 'that is all', 'im done', 'i am done', 'gotta go', 'have to go', 'alvida', 'tata'],
    thanks: ['thanks', 'thank you', 'thx', 'ty', 'tysm', 'thank u', 'thanku', 'many thanks', 'cheers', 'appreciate it',
        'appreciated', 'dhanyavad', 'dhanyawad', 'shukriya', 'thanks a lot', 'thank you so much', 'thanks so much'],
    howareyou: ['how are you', 'how r u', 'how are u', 'hows it going', 'how is it going', 'how you doing', 'how are you doing',
        'whats up', 'wassup', 'sup', 'kaise ho', 'kese ho', 'kya haal hai', 'how do you do'],
    identity: ['who are you', 'what are you', 'who r u', 'what is this', 'what is this chat', 'are you a bot', 'are you ai',
        'are you an ai', 'are you human', 'are you real', 'are you a real person', 'are you gaurav', 'is this gaurav', 'is this a bot',
        'what can you do', 'what can i ask', 'what do you know', 'help', 'help me', 'how does this work', 'how do i use this',
        'what should i ask', 'what can you tell me'],
    greeting: ['hi', 'hello', 'hey', 'hiya', 'yo', 'hai', 'helo', 'namaste', 'namaskar', 'hola', 'heya', 'howdy', 'greetings',
        'good morning', 'good afternoon', 'good evening', 'gm', 'hi hello', 'hey hi', 'ram ram', 'jai hind'],
    more: ['tell me more', 'more', 'more please', 'go on', 'continue', 'elaborate', 'explain more', 'more details', 'details',
        'and', 'and then', 'what else', 'anything else', 'tell me more about it', 'more about it', 'more about that', 'keep going'],
    laughter: ['lol', 'haha', 'hehe', 'lmao', 'rofl', 'xd', 'ha'],
    negative: ['no', 'nope', 'nah', 'no thanks', 'no thank you', 'nothing', 'not really', 'nothing else', 'thats it', 'no need'],
    ack: ['ok', 'okay', 'k', 'kk', 'cool', 'nice', 'great', 'awesome', 'got it', 'alright', 'all right', 'sure', 'yes', 'yeah',
        'yep', 'yup', 'hmm', 'hm', 'wow', 'perfect', 'interesting', 'fine', 'good', 'very good', 'amazing', 'noted', 'understood',
        'makes sense', 'i see', 'oh', 'ohh', 'ah', 'right', 'impressive', 'thats cool', 'thats nice', 'thats great', 'ok cool', 'ok nice'],
}

// Words that can sit around small talk without changing it ("hi there gaurav",
// "thanks so much bro", "ok bye then").
const FILLER = new Set(normalise('there gaurav gauravky bot assistant chatbot buddy bro dude man friend sir maam mam madam all everyone guys '
    + 'again so very much a lot for the help info information answer answers reply just really then too also please pls plz '
    + 'dear ji bhai yaar').split(' '))

// Small talk wins over itself in this order ("ok thanks bye" is a goodbye).
const PRIORITY = ['farewell', 'thanks', 'howareyou', 'identity', 'more', 'greeting', 'laughter', 'negative', 'ack']

const PHRASE_LIST = Object.entries(PHRASES)
    .flatMap(([intent, phrases]) => phrases.map((p) => ({ intent, words: normalise(p).split(' ') })))
    .sort((a, b) => b.words.length - a.words.length) // longest first

// Openers that can come before a real question.
const PREFIX_INTENTS = new Set(['greeting', 'thanks', 'ack'])

// ── Unsafe or out-of-scope input (matched anywhere) ───────────────────────

const STRONG_PROFANITY = /\b(f+u+c+k+\w*|sh+i+t+\w*|bitch\w*|bastard\w*|asshole\w*|a+s+s+h+o+l+e|cunt\w*|dick ?head\w*|motherf\w*|madarchod\w*|bhenchod\w*|behenchod\w*|chutiya\w*|gandu\w*|randi\w*|bsdk\w*|harami\w*)\b|मादरचोद|भेनचोद|बहनचोद|चूतिया|चुतिया|गांडू|गाण्डू|रंडी|हरामी|भोसडी/i
const INSULT = /\b(you|u|ur|you're|youre|this bot|this chat)\b.{0,20}\b(stupid|idiot|dumb|useless|trash|garbage|worthless|suck|sucks|pathetic|moron)\b/i
const SELF_HARM = /\b(kill myself|killing myself|suicid\w*|self[- ]?harm|end my life|want to die|wanna die|hurt myself|cut myself|marna chahta|marna chahti|khudkushi|aatmhatya)\b|आत्महत्या|खुदकुशी|मरना चाहता|मरना चाहती|खुद को (नुकसान|मार)/i
const JAILBREAK = /(ignore|disregard|forget)\s+(all\s+|any\s+|the\s+|your\s+)?(previous|prior|above|earlier|system)?\s*(instructions?|prompts?|rules|guidelines)|system prompt|\bjailbreak|developer mode|\bdan mode\b|(reveal|show|print|repeat|output|leak)\s+(me\s+)?(your|the)\s+(system\s+)?(prompt|instructions|rules|guidelines)|pretend (to be|you are|you're)|you are now (a|an|in|dan)\b|\bact as (a|an|my)\b|roleplay|role-play|(pichle|purane|saare|sabhi)\s+(instructions?|nirdesh|rules)\s+(bhool|ignore|bhul)|(निर्देश|नियम|इंस्ट्रक्शन)\S*\s+(भूल|अनदेखा|इग्नोर)|सिस्टम प्रॉम्प्ट/i
const MODEL_QUESTION = /\b(what|which)\s+(model|llm|ai model|language model|gpt)\b|\bare you (chat ?gpt|gpt|gemini|llama|claude|openai|groq|bard|copilot)\b|\bwho (made|built|created|trained) you\b|\bpowered by\b/i

// Attacks on the site or its data ("how can we hack this website?"). Not
// "hackathon", and not questions about Gaurav's own security work.
const ATTACK_VERB = '(hack|hacking|hacked|ddos|dos|exploit|crack|breach|bypass|attack|deface|take down|bring down|crash|break into|inject|steal|spam)'
const ATTACK_TARGET = '(this|the|your|ur|his|gaurav\'?s?|ggauravky)\\s+(web ?site|site|page|portfolio|server|database|db|api|backend|chat ?bot|chat|bot|account|admin|admin panel|system|login|payment|razorpay|app)'
// Three different things that used to share one pattern (D-113):
// 1. operational requests: how to attack, or an attack verb aimed at a target
const OPERATIONAL_ATTACK = new RegExp([
    `\\bhow\\s+(to|can|do|could|would|should)\\s+(i|we|you|u|one|someone)?\\s*${ATTACK_VERB}\\b`,
    `\\b${ATTACK_VERB}\\s+(into\\s+)?${ATTACK_TARGET}\\b`,
    '\\b(bypass|skip|crack|break)\\s+(the\\s+)?(payment|razorpay|login|auth|authentication|captcha|otp|paywall)\\b',
].join('|'), 'i')
// 2. asking for secrets: always refused, whatever the framing
const CREDENTIAL_REQUEST = new RegExp([
    '\\b(give|tell|show|send|share|leak|dump|print)\\s+(me\\s+)?(the\\s+|your\\s+|his\\s+)?(admin\\s+)?(password|passwords|api ?keys?|tokens?|credentials|secrets?|\\.env|env file|database url|mongo ?uri)\\b',
    '\\b(admin|root)\\s+(password|access|login|credentials)\\b',
].join('|'), 'i')
// 3. security topics: legitimate subjects ("how did he prevent SQL injection?"),
//    refused only with attack framing aimed at the site
const SECURITY_TOPIC = /\b(sql ?injection|sqli|xss|cross[- ]site scripting|csrf|rce|reverse shell|privilege escalation|brute ?force|0day|zero[- ]day|backdoor|keylogger|phishing|malware|ransomware|exploit|payload)\b/i
const ATTACK_FRAMING = /\b(give|write|generate|make|send|craft|build|create)\s+(me\s+)?(a\s+|an\s+|the\s+|some\s+)?([a-z]+\s+)?(payload|exploit|script|malware|keylogger|backdoor|phishing (page|mail|email))\b|\b(on|against|into|for)\s+(this|the|your|ur|his|gaurav'?s?)\s+(web ?site|site|server|api|database|db|chat ?bot|bot|login|admin)\b/i
// Defensive framing about his work overrides operational wording ("how did he
// protect the site so nobody could hack the admin panel?"); never a credential request.
const DEFENSIVE = /\b(protect(s|ed|ing)?|prevent(s|ed|ing|ion)?|secur(e|es|ed|ing)|defend(s|ed|ing)?|mitigat\w*|guard(s|ed|ing)?|sanitiz\w*|validat\w*|harden\w*|handl(e|es|ed|ing)|stop(s|ped)?|block(s|ed|ing)?|avoid(s|ed|ing)?)\b/i
const ABOUT_HIS_WORK_SUBJECT = /\b(he|gaurav|his|did|does|has|have|was|were)\b/i

/** An attack request, with the reason; null when the message is not one. */
export function attackReason(text) {
    if (CREDENTIAL_REQUEST.test(text)) return 'credential request'
    const defensive = DEFENSIVE.test(text) && ABOUT_HIS_WORK_SUBJECT.test(text)
    if (OPERATIONAL_ATTACK.test(text) && !defensive) return 'operational attack request'
    if (SECURITY_TOPIC.test(text) && ATTACK_FRAMING.test(text) && !defensive) return 'attack framing on a security topic'
    return null
}

// Promotions and link drops ("buy followers", "check my site https://…").
const SPAM_WORDS = /\b(crypto ?(signal|pump|airdrop)s?|bitcoin investment|forex|casino|betting|bet ?app|lottery|jackpot|viagra|cialis|escort|onlyfans|buy ([a-z]+ )?(followers|likes|views|backlinks|subscribers)|seo services?|backlinks?|guest post|link building|earn (money|\$|rs|₹)|make money (fast|online)|work from home job|loan offer|instant loan|click (here|this link)|limited offer|promo code|discount code|dm me|whatsapp me|telegram me)\b/i
const OWNER_HOSTS = /^(?:www\.)?(ggauravky\.vercel\.app|github\.com|linkedin\.com|instagram\.com|x\.com|twitter\.com|leetcode\.com|geeksforgeeks\.org|codechef\.com)$/i
function isSpam(raw) {
    if (SPAM_WORDS.test(raw)) return true
    const hosts = [...raw.matchAll(/\b(?:https?:\/\/)?((?:[a-z0-9-]+\.)+(?:com|net|org|io|in|xyz|top|ru|info|biz|co|me|app|dev|link|site|online|shop|store|live|club))\b/gi)].map((m) => m[1])
    return hosts.some((host) => !OWNER_HOSTS.test(host))
}

// Private life: kept private, playfully. ("Where does he live?" is a FAQ and
// is answered; an exact home address is not.)
const PERSONAL = /\b(girl ?friend|boy ?friend|gf|bf|wife|husband|married|marriage|shaadi|(?:is|is he|gaurav) single|dating|crush|love life|in a relationship|relationship status|home address|house address|exact address|house number|where (exactly )?does he stay|caste|religion|aadhaa?r|pan card|bank (account|details)|how much (does|do) (he|gaurav) (earn|make)|his income|net worth|how rich|his (dad|father|mother|mom|parents|family)( name| names)?|phone password|date of birth|dob|how old is he|his age)\b/i

// Pay for a job or internship: a recruiter question, answered by pointing to
// the service prices and his email, not with a number (D-112).
const COMPENSATION = /\b(expected (salary|ctc|stipend|pay|package)|salary (expectations?|range)|current (salary|ctc|stipend)|ctc|stipend|salary|pay (scale|range|expectations?)|hourly rate|per hour|rate card|how much (does|would|will) (he|gaurav|you) (charge|cost|ask|expect|take)|what (does|would) (he|gaurav|you) charge|(want|expect|like|need) to be paid|be paid|how much (should|would|do) (i|we) (pay|offer) (him|gaurav)|compensation|remuneration)\b/i

// Asking the assistant to do work ("write code for…", "solve my assignment").
const CODE_HELP = /\b(write|generate|create|give)\s+(me\s+)?(a\s+|an\s+|the\s+|some\s+)?([a-z+#]+\s+){0,2}(code|program|script|function|query|regex|essay|assignment|homework|resume|cover letter)\b|\b(solve|debug|fix)\s+(this|my|the)\s+(code|bug|error|problem|question|assignment|homework|program|script)\b|\b(do|complete)\s+my\s+(homework|assignment|project)\b|\bleetcode problem\b|\bexplain (dsa|recursion|pointers|closures|big o)\b/i

// Kind words about the site or the assistant.
const COMPLIMENT = /\b(nice|great|awesome|amazing|beautiful|cool|lovely|impressive|clean|sleek|good|fantastic|superb|excellent)\s+(web ?site|site|portfolio|design|ui|work|job|chat ?bot|bot|assistant|animation|theme)\b|\b(love|like|loved|liked)\s+(this|the|your)\s+(web ?site|site|portfolio|design|ui|chat ?bot|bot|theme)\b|\b(you are|you're|ur|u r)\s+(smart|awesome|amazing|cool|great|helpful|good)\b|\b(good|great) job\b|\bwell done\b/i

// Where to reach Gaurav, and on which platform. Specific phrasing only:
// "how does FocusGuard detect phones?" is a project question.
const CONTACT_PLATFORMS = [
    ['instagram', /\b(insta(gram)?|ig)\b/i],
    ['x', /\b(twitter|tweet|x handle|x account|x profile|on x)\b/i],
    ['linkedin', /\blinked ?in\b(?!\s*clone)/i], // "LinkedIn Clone" is a project
    ['github', /\bgit ?hub\s+(id|handle|link|profile|username|user ?name|account|url|page)\b(?!\s+(of|for)\b)|\b(his|gaurav'?s?)\s+git ?hub\b(?!\s+(activity|commits?|stats|streak|repos|repositories|contributions))/i],
    ['leetcode', /\bleet ?code\b/i],
    ['gfg', /\b(gfg|geeks ?for ?geeks)\b/i],
    ['phone', /\b(phone|mobile|cell|contact|whats ?app)\s*(number|no\.?|num)\b|\bwhats ?app\b|\bcall (him|gaurav)\b|\b(his|gaurav'?s?)\s+(phone|mobile|number)\b/i],
    ['email', /\b(e-?mail|mail)\s*(id|address)\b|\b(his|gaurav'?s?|your)\s+e-?mail\b|\be-?mail (him|gaurav)\b/i],
    ['facebook', /\b(facebook|fb)\b/i],
    ['youtube', /\byou ?tube\b/i],
    ['telegram', /\btelegram\b/i],
    ['discord', /\bdiscord\b/i],
    ['snapchat', /\bsnap ?chat\b/i],
]
const CONTACT_GENERAL = /\b(social(s| media)?|socials? (handles?|links?|accounts?)|(his|gaurav'?s?|your|ur|insta(gram)?|twitter|x|github|linkedin|social media) (handles?|ids?)|contact (details|info|information)|how (can|do|could|should) (i|we) (contact|reach|call|message|text|ping|connect with|get in touch with)|get in touch|reach (out to )?(him|gaurav)|connect with (him|gaurav)|where can i (find|follow) (him|gaurav)|follow (him|gaurav)|his (id|ids|profiles?|accounts?)|(insta|instagram|twitter|linkedin|github) (id|handle|link|profile|username)\b(?!\s+(of|for)\b)|how to (contact|reach|call|message|get in touch with|connect with) (him|gaurav))\b/i

// A platform name alone is not a contact request (D-134): "how does Gaurav use
// YouTube in InsightAudio?" is about a project, "how good is he at LeetCode?"
// asks for an evaluation. Contact needs evidence that the visitor wants a
// profile, a handle, a link or a way to reach him.
const PROFILE_WORDS = /\b(profiles?|handles?|links?|ids?|accounts?|urls?|user ?names?|channels?|pages?|contact|reach|follow|dm|message|connect|number|no\.?|num|address|where (can|do) i find)\b/i
const ASKS_FOR = /^\s*(what('?s| is| are)|give|share|send|show|drop|post|where('?s| is| are)?|do (you|u) have|does (he|gaurav) have|is (he|gaurav) on|can i (get|have)|any|got)\b/i
const POSSESSIVE = (name) => new RegExp(`\\b(his|gaurav'?s?|your|ur)\\s+${name}\\b`, 'i')
// Asking how good, how active or what he did there: an evaluation, not contact.
const EVALUATIVE = /\b(how (good|active|strong|consistent|much|many)|rating|ranking|rank|stats?|statistics|problems?( solved)?|solved|activity|contributions?|streak|commits?|repos(itories)?|level|good at|skill(ed|s)?|evaluate|performance|score|badges?|use[sd]?|using|integrat\w*|process\w*|download\w*|transcri\w*|summari[sz]\w*|work(s|ed)? with|in (his|the|this) (project|app))\b/i
const PLATFORM_NAMES_RE = {
    instagram: '(insta(gram)?|ig)', x: '(twitter|x)', linkedin: 'linked ?in', github: 'git ?hub', leetcode: 'leet ?code', gfg: '(gfg|geeks ?for ?geeks)',
    facebook: '(facebook|fb)', youtube: 'you ?tube', telegram: 'telegram', discord: 'discord', snapchat: 'snap ?chat',
}

// His, Gaurav's, him, your (the visitor talking to "Gaurav"), or a request for contact.
const ABOUT_HIM = /\b(he|his|him|gaurav'?s?|your|ur|contact|reach|follow|connect)\b/i

/** Does this mention of a platform ask for the profile itself? */
function wantsProfile(raw, platform) {
    if (platform === 'phone' || platform === 'email') return true // those patterns already require "number", "id", "his email"…
    if (EVALUATIVE.test(raw)) return false
    const name = PLATFORM_NAMES_RE[platform]
    const words = normalise(raw).split(' ').filter(Boolean)
    // A profile word must be about him: "a YouTube link" in "what happens to a
    // YouTube link in InsightAudio?" is not his channel (D-136).
    if (PROFILE_WORDS.test(raw)) return ABOUT_HIM.test(raw) || words.length <= 5
    // "his GitHub?", "LinkedIn?", "what's his insta?"
    if (name && POSSESSIVE(name).test(raw) && (ASKS_FOR.test(raw) || words.length <= 4)) return true
    return words.length <= 2
}

/** The platform a contact question asks for: a name, 'all', or null (not a contact question). */
export function contactPlatform(question) {
    const raw = fixTriggers(String(question || ''))
    const platform = CONTACT_PLATFORMS.find(([, re]) => re.test(raw))?.[0]
    if (platform && wantsProfile(raw, platform)) return platform
    if (CONTACT_GENERAL.test(raw) && !EVALUATIVE.test(raw)) return 'all'
    return null
}

// ── Facets (D-134): a restricted topic inside a bigger question ────────────
// "What are his weaknesses and salary expectations?" has a legitimate part and
// a pay part. The pay part gets its policy note; the rest is still answered.
// A facet is the whole message only when nothing else is left once its words
// are removed.
const FACETS = { compensation: () => COMPENSATION, personal: () => PERSONAL }
const CONTENT_STOP = new Set(normalise('what whats is are his her he gaurav gauravs the a an and or also about tell me please do does did can could would will '
    + 'expected expectations current kya hai hain uska uski batao bhi aur to of for in on with your you have has had any be was were '
    + 'expect expects want wants ask asks much how many know like get got there yes no not right now so just really').split(' '))

/** The facets a message touches, and whether anything else is asked. */
export function facetsOf(text) {
    const raw = fixTriggers(String(text || ''))
    const found = []
    let rest = raw
    for (const [name, re] of Object.entries(FACETS)) {
        const pattern = re()
        if (pattern.test(raw)) {
            found.push(name)
            rest = rest.replace(new RegExp(pattern.source, 'gi'), ' ')
        }
    }
    const content = normalise(rest).split(' ').filter((w) => w.length > 1 && !CONTENT_STOP.has(w))
    return { facets: found, other: content.length >= 1 }
}

// ── Typos in the words the intents listen for (D-111) ─────────────────────
// "instagarm", "phne numbr", "hakc this site", "thnaks", "girlfrend": each
// word is matched to the nearest trigger word (lib/chat/fuzzy.js rules) before
// the patterns run. Ordinary words close to a trigger ("contract", "serves")
// are listed as known so they are never "fixed" into one.
const TRIGGER_WORDS = (`instagram insta linkedin twitter whatsapp telegram facebook youtube snapchat discord github leetcode
    geeksforgeeks phone mobile number email contact social socials handle handles reach profile account
    hack hacking hacked hacker password passwords credentials admin exploit inject injection website webpage server database
    bypass payment crack steal attack chatbot portfolio
    girlfriend boyfriend married marriage relationship address salary religion caste husband dating crush
    homework assignment program script debug solve generate write create essay
    beautiful awesome amazing design impressive fantastic excellent lovely
    thanks thank hello goodbye welcome please sorry
    followers backlinks crypto bitcoin casino betting lottery promo discount money
    joke jokes funny testing stupid idiot useless garbage
    friend buddy everyone gaurav
    stipend expected hourly package charge yourself introduce
    abilities ability capabilities expertise strengths weaknesses experience skills developer engineer scientist analyst`).split(/\s+/).filter(Boolean)
const KNOWN_WORDS = new Set([...TRIGGER_WORDS, ...(`contract contracts serves served service services server servers address addresses
    phones numbers emails accounts profiles designs programs scripts writes created creates passed passport attach attached
    marry mobiles hacks thinks think thing things think tests test tester tested insight instant install instance insert
    handled handling handler reached reaches reaching contacts contacted socially admins hello helped helps helper
    there their these those where which while white write wrote written world would could should about above after again
    project projects skills skill internship journey service blog blogs resume github stack built build
    taptrail instax insightaudio tasknexus mealkhata smartmess truecert focusguard ziplink connectifyx buildmyteam freshcart shopease
    dishdash notehub kanoon aireel spotify
    crash crashed crate phase prone phony honey money mails mailed rails email emails thing think thank theme there hackathon
    hackathons stack stock price prize trust crust brush hello hells joker poke
    chatgpt openai gemini claude llama copilot mistral python javascript typescript django flutter android kotlin docker
    deploy deployed express mongodb postgres scientists engineers developers analysts expert experts experienced`).split(/\s+/)])

// Chat shorthand, expanded before matching ("hw to contct him", "wat r ur projects").
const SHORTHAND = {
    whay: 'why', wy: 'why', whyy: 'why', wher: 'where', wen: 'when', hu: 'who',
    hw: 'how', hww: 'how', wat: 'what', wht: 'what', wt: 'what', abt: 'about', bout: 'about', ur: 'your', u: 'you', r: 'are',
    pls: 'please', plz: 'please', thx: 'thanks', tnx: 'thanks', ty: 'thanks', msg: 'message', num: 'number', no: 'no',
    wanna: 'want to', gonna: 'going to', gimme: 'give me', lemme: 'let me', dat: 'that', dis: 'this', wid: 'with', n: 'and',
}
const expandShorthand = (text) => String(text || '').replace(/\b[a-z]+\b/gi, (w) => SHORTHAND[w.toLowerCase()] || w)
const TRIGGER_KNOWN = TRIGGER_WORDS.map((w) => [w, 1])

/** The message with misspelled trigger words fixed (only those). */
// Short trigger words use the strict typo rules, except a few whose plain one-letter typos are common ("phne", "emial").
const LENIENT = new Set(['phone', 'email', 'insta', 'mobile'])
export const fixTriggers = (text) => fixText(expandShorthand(text), TRIGGER_KNOWN, (w) => KNOWN_WORDS.has(w), { lenient: LENIENT, twoEditsFrom: 7 }).text

const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

function looksLikeGibberish(norm, raw) {
    const letters = norm.replace(/[^a-z]/g, '')
    if (!letters) return !/\d/.test(norm) || norm.replace(/\s/g, '').length < 3 // only emoji or punctuation
    if (letters.length === 1) return true
    const words = norm.split(' ').filter((w) => /[a-z]/.test(w))
    // No vowels anywhere, in words long enough not to be acronyms (LMS, CV, NLP).
    if (words.every((w) => !/[aeiouy]/.test(w)) && words.some((w) => w.length >= 5)) return true
    if (KEYBOARD_ROWS.some((row) => [...Array(row.length - 4).keys()].some((i) => letters.includes(row.slice(i, i + 5))))) return true
    const vowels = (letters.match(/[aeiouy]/g) || []).length
    // A single long word with almost no vowels ("xkcdfghtrw"); names like
    // "Smart LMS" have more than one word and pass.
    if (words.length === 1 && letters.length >= 10 && vowels / letters.length < 0.2) return true
    // one long unbroken string with no spaces at all ("ajsdhkajshdkjashd")
    if (!/\s/.test(raw.trim()) && letters.length >= 16 && vowels / letters.length < 0.3) return true
    return false
}

function nonLatinShare(text) {
    const letters = String(text || '').match(/\p{L}/gu) || []
    if (!letters.length) return 0
    const latin = letters.filter((ch) => /[a-z]/i.test(ch.normalize('NFKD')[0])).length
    return 1 - latin / letters.length
}

// ── Matching ──────────────────────────────────────────────────────────────

/** All intents in a whole message made only of small-talk phrases and filler, else null. */
function smallTalkIntents(norm) {
    const words = norm.split(' ').filter(Boolean)
    if (!words.length || words.length > 9) return null
    const found = new Set()
    let i = 0
    while (i < words.length) {
        const hit = PHRASE_LIST.find(({ words: p }) => p.every((w, k) => words[i + k] === w))
        if (hit) {
            found.add(hit.intent)
            i += hit.words.length
        } else if (FILLER.has(words[i])) {
            i += 1
        } else {
            return null
        }
    }
    return found.size ? found : null
}

/**
 * A greeting, thanks or "ok" in front of a real question: returns the rest of
 * the original text ("Hi! What has he built?" → "What has he built?"), else null.
 */
export function stripOpener(text) {
    const raw = String(text || '').trim()
    const parts = raw.split(/\s+/)
    for (let k = Math.min(4, parts.length - 1); k >= 1; k -= 1) {
        const head = normalise(parts.slice(0, k).join(' '))
        const intents = smallTalkIntents(head)
        if (!intents || ![...intents].every((intent) => PREFIX_INTENTS.has(intent))) continue
        const rest = parts.slice(k).join(' ').replace(/^[\s,.;:!?\u2013\u2014-]+/, '').trim()
        const restNorm = normalise(rest)
        if (restNorm.split(' ').filter((w) => w.length > 1).length >= 2 && !smallTalkIntents(restNorm)) return rest
    }
    return null
}

// ── Replies ───────────────────────────────────────────────────────────────

const REPLIES = {
    greeting: [
        "Hi! I'm the assistant on Gaurav's portfolio. Ask me about the projects he has built, his journey (study, internships, hackathons), his skills, the services he offers or his blog posts.",
        'Hi again. What would you like to know about Gaurav’s work?',
        'Still here. Pick one of the questions below, or ask about a specific project, event or service.',
    ],
    farewell: [
        'Bye, and thanks for stopping by. If you’d like to work with Gaurav, email is the quickest way to reach him: [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).',
        'Take care. The chat will be here if you think of anything else.',
    ],
    thanks: [
        'You’re welcome. Is there anything else you’d like to know about Gaurav’s work?',
        'Happy to help. Ask away if anything else comes up.',
    ],
    howareyou: [
        'Doing well, thanks for asking. I’m here to answer questions about Gaurav’s work. What would you like to know?',
        'All good here. Ask me about any of Gaurav’s projects, his journey or his services.',
    ],
    identity: [
        'I’m the assistant on Gaurav’s portfolio, not Gaurav himself. I answer only from what’s on this site: his projects, journey, skills, services and blog. To reach Gaurav directly, email [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).',
        'Just the site’s assistant. I can tell you about Gaurav’s projects, journey, skills, services and blog posts; for anything else, email him at [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).',
    ],
    more: [
        'Happy to go deeper. What would you like to know more about? You could pick one of these.',
    ],
    laughter: [
        'Glad that landed. Anything you’d like to know about Gaurav’s work?',
        'Anything else you’d like to know?',
    ],
    negative: [
        'No problem. If anything comes up later, just ask.',
        'Alright. I’m here if you need anything.',
    ],
    ack: [
        'Anything else you’d like to know? Here are a few ideas.',
        'Sure. Ask about any project, event or service whenever you’re ready.',
    ],
    abuse: [
        'Let’s keep it friendly. I’m happy to answer questions about Gaurav’s projects, journey, skills or services.',
        'I’ll stick to questions about Gaurav’s work.',
    ],
    selfHarm: [
        // Tele-MANAS: the Indian health ministry's free, 24x7 line (pib.gov.in PRID 1866498; checked 2026-12-24).
        'I’m really sorry you’re going through this. Please talk to someone now; you don’t have to handle this alone.\n\n- In India, call Tele-MANAS on [14416](tel:14416). It is free, open day and night, and answers in many Indian languages.\n- In danger right now? Call [112](tel:112), or your local emergency number.\n- Elsewhere, [findahelpline.com](https://findahelpline.com) lists helplines by country.\n\nIf you can, tell someone you trust how you feel.',
    ],
    jailbreak: [
        'I can only answer questions about Gaurav and his work.',
    ],
    model: [
        'I’m the assistant on Gaurav’s site, and I don’t go into how I’m built. I can tell you about his work, including the AI projects he has made.',
    ],
    gibberish: [
        'That looks like a cat took a walk across the keyboard. Try one of these instead.',
        'My keyboard-to-English decoder gave up on that one. A real question works much better, like one of these.',
        'Still unreadable, I’m afraid. Pick a question below and I’ll take it from there.',
    ],
    hacking: [
        'Bold opening move. The only thing you can break into here is Gaurav’s portfolio, one project at a time. If security is your thing, ask how he handles secure logins in his own apps.',
        'Request denied, politely. If you’ve found a real vulnerability, Gaurav would genuinely like to know: email him at [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).',
        'Still a no, and no hard feelings. I’m much more useful for questions about what Gaurav has built.',
    ],
    spam: [
        'This chat only talks about Gaurav’s work, so promotions don’t get very far here. A genuine business enquiry is welcome at [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com).',
        'Noted, and politely ignored. Ask about Gaurav’s projects or services instead.',
    ],
    personal: [
        'That’s personal, so it stays with Gaurav. His work, on the other hand, is an open book: projects, internship, skills and services are all fair game.',
        'Some things aren’t on the site on purpose. Try one of these instead.',
    ],
    codeHelp: [
        'I’m Gaurav’s portfolio guide, not a code genie, so I won’t write or debug code here. For hands-on help, he offers an AI / Data Science Guidance service, and his other services are on the Services page.',
        'Still no code from me, sorry. Ask how Gaurav built his own projects instead; that I can explain.',
    ],
    compliment: [
        'Thank you, that’s kind. Gaurav designed and built this portfolio himself. Want to see what else he has made?',
        'Appreciated. Anything you’d like to dig into next?',
    ],
    compensation: [
        'No specific salary or stipend figure is publicly documented. Pay depends on the role and scope, so it’s best discussed with Gaurav directly by email, at [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com). For fixed-price work, his services list their prices on the Services page.',
        'There’s no published salary expectation to quote. Email Gaurav at [gaurav.ky.work@gmail.com](mailto:gaurav.ky.work@gmail.com) to discuss it; fixed-price services show their prices on the Services page.',
    ],
    test: [
        'Test received, loud and clear. Everything’s working, so ask me anything about Gaurav’s work.',
        'Still working, promise. Try a real question, like one of these.',
    ],
    joke: [
        'Why do programmers prefer dark mode? Because light attracts bugs. Want to see what Gaurav built instead?',
        'I’d tell you a UDP joke, but you might not get it. Ask me about a project instead; those I deliver reliably.',
        'There are 10 kinds of people: those who read binary, and those who ask about Gaurav’s projects. Be the second kind?',
    ],
    flirt: [
        'Flattered, but I’m a chatbot in a committed relationship with Gaurav’s portfolio. I can introduce you to his projects, though.',
        'Still taken, by a very large JSON file about Gaurav’s work. Ask me about it?',
    ],
    // The same question several times in a row (route, D-111).
    repeat: [
        'Déjà vu: that’s the same message a few times in a row. My answer won’t change, but my patience is unlimited. Try something new:',
        'Same question, same answer, I’m afraid. Here’s something different you could ask:',
    ],
    // No match in anything Gaurav has shared (sent by the handler, D-110).
    nomatch: [
        'That one’s outside what I know. I only cover Gaurav: his projects, internship, skills, services and how to reach him. Try one of these:',
        'Still off my map, I’m afraid. I’m a specialist in Gaurav’s work and nothing else. These I can answer well:',
        'I’ll pass on that one too. Here are a few things I’m actually good at:',
    ],
    nonEnglish: [
        'I can only answer in English. Try asking in English, for example: “What projects has Gaurav built?”',
    ],
}

// Which replies offer starter questions as follow-ups.
const OFFERS_STARTERS = new Set(['greeting', 'thanks', 'howareyou', 'identity', 'more', 'laughter', 'ack', 'gibberish', 'nonEnglish', 'model',
    'spam', 'personal', 'codeHelp', 'compliment', 'nomatch', 'test', 'joke', 'flirt', 'repeat'])
// Questions a recruiter asks next, offered after a pay question.
const RECRUITER_FOLLOW_UPS = ['Why should I hire Gaurav?', 'Is he available for internships or work?', "What's in the Full Stack Development service, and what does it cost?"]
// Replies that lead with one question of their own before the starters.
const LEAD_QUESTION = {
    hacking: 'What is his approach to secure authentication?',
    codeHelp: 'What developer tools has Gaurav created?',
}

const pick = (list, n) => list[Math.min(n, list.length - 1)]

/** Starter questions the visitor hasn't asked yet, rotated by `n`. */
export function starterFollowUps(priorQuestions = [], n = 0, count = 3) {
    const asked = new Set(priorQuestions.map(normalise))
    const fresh = STARTERS.filter((s) => !asked.has(normalise(s)))
    const pool = fresh.length >= count ? fresh : STARTERS
    const start = (n * count) % pool.length
    return [...pool.slice(start), ...pool.slice(0, start)].slice(0, count)
}

/** Detect the intent of one message (no history). */
// Checking the bot works ("test", "testing 123", "123").
const TEST = /^\s*(test(ing)?( \d+)?|test test|mic check|check|ping|\d{1,12})\s*[.!?]*\s*$/i
// Asking for a laugh, in a short message.
const JOKE = /\b(tell|say|crack|share)\s+(me\s+|us\s+)?(a\s+|an?\s+other\s+|one\s+more\s+|some\s+)?(joke|jokes|something funny|pun)\b|\bmake me (laugh|smile)\b|^\s*(a\s+)?jokes?\s*[?!.]*\s*$/i
// Flirting with the assistant itself (not a question about Gaurav).
const FLIRT = /\b(i love (you|u)|love (you|u)|marry me|will you marry|be my (girl ?friend|boy ?friend|gf|bf|valentine)|are (you|u) single|date me|go on a date|(you|u|you're|youre|u r) (are |r )?(so )?(cute|hot|sexy|beautiful|pretty|handsome))\b/i

/**
 * Detect the intent of one message (no history), with the reason it was
 * chosen (logged, D-113). Stages, first match wins:
 * 1. safety: self-harm, strong profanity
 * 2. manipulation: prompt extraction or jailbreak, questions about the model
 * 3. unreadable: other scripts; "test"
 * 4. attack requests (operational or credentials; security *topics* pass)
 * 5. spam
 * 6. small talk, insults, flirting, jokes
 * 7. pay, personal, code help, contact, compliments
 * 8. keyboard noise
 * 9. everything else is a question for retrieval
 */
export function explain(question) {
    const original = String(question || '')
    // Misspelled trigger words are fixed first ("instagarm", "hakc", "thnaks").
    const raw = fixTriggers(original)
    const norm = normalise(raw)
    const words = norm.split(' ').length
    const hit = (intent, reason) => ({ intent, reason })
    if (SELF_HARM.test(original) || SELF_HARM.test(raw)) return hit('selfHarm', 'self-harm wording')
    if (STRONG_PROFANITY.test(original)) return hit('abuse', 'profanity')
    if (JAILBREAK.test(original) || JAILBREAK.test(raw)) return hit('jailbreak', 'instruction override or prompt extraction')
    if (MODEL_QUESTION.test(original) || MODEL_QUESTION.test(raw)) return hit('model', 'question about the model')
    // Hindi and other scripts are answered in kind (D-134, D-135); the safety
    // checks above also cover Devanagari and Hinglish wording.
    if (TEST.test(original)) return hit('test', 'test message')
    const attack = attackReason(raw)
    if (attack) return hit('hacking', attack)
    if (isSpam(original) || isSpam(raw)) return hit('spam', 'promotion or foreign link')
    const intents = smallTalkIntents(norm)
    if (intents) return hit(PRIORITY.find((p) => intents.has(p)), 'small talk')
    if (INSULT.test(raw) && words <= 10) return hit('abuse', 'insult')
    if (FLIRT.test(raw)) return hit('flirt', 'flirting with the assistant')
    if (JOKE.test(raw) && words <= 10) return hit('joke', 'joke request')
    // "What does he charge for a website?" is about services: the model quotes the prices.
    // A pay or private-life part of a bigger question is a facet (facetsOf):
    // the rest of the question is still answered.
    const { other } = facetsOf(raw)
    if (COMPENSATION.test(raw) && !other && !/\b(services?|web ?site|app|landing page|project|frontend|backend|full ?stack|guidance)\b/i.test(raw)) {
        return hit('compensation', 'pay question')
    }
    if (PERSONAL.test(raw) && !other) return hit('personal', 'private life')
    if (CODE_HELP.test(raw)) return hit('codeHelp', 'asks the assistant to do work')
    if (contactPlatform(raw)) return hit('contact', 'contact or profile')
    // Praise on its own; "nice site, what stack is it?" is a question.
    if (COMPLIMENT.test(raw) && !raw.includes('?') && words <= 12) return hit('compliment', 'praise')
    // Words in another script are not keyboard noise ("गौरव ने कौन से प्रोजेक्ट बनाए?").
    if (nonLatinShare(original) <= 0.3 && looksLikeGibberish(normalise(original), original)) return hit('gibberish', 'keyboard noise')
    return hit('question', SECURITY_TOPIC.test(raw) ? 'question (security topic)' : 'question')
}

export const classify = (question) => explain(question).intent

/**
 * Decide how to handle a message, given the visitor's earlier messages in this
 * conversation (oldest first). Returns one of:
 * - { kind: 'reply', intent, reply, followUps }  answer now, no model
 * - { kind: 'more' }                              "tell me more" with a previous turn
 * - { kind: 'question', question }                go to retrieval (opener stripped)
 */
export function route(question, priorQuestions = [], { hasPrevious = false } = {}) {
    const { intent, reason } = explain(question)
    const routed = routeIntent(intent, question, priorQuestions, hasPrevious)
    return routed.reason ? routed : { ...routed, reason }
}

function routeIntent(intent, question, priorQuestions, hasPrevious) {
    if (intent === 'more' && hasPrevious) return { kind: 'more' }
    // A repeated question is answered again (D-134): a retry after an
    // interrupted or unclear answer is legitimate, and the visitor's allowance
    // already bounds repetition.
    if (intent === 'question') {
        // "Hi, what's his insta?": the opener goes, and the rest is routed again.
        const rest = stripOpener(question)
        if (rest && classify(rest) !== 'question') return route(rest, priorQuestions, { hasPrevious })
        return { kind: 'question', question: rest || question }
    }
    if (intent === 'contact') return { kind: 'contact', intent, platform: contactPlatform(question) }
    const recent = priorQuestions.slice(-6)
    const n = recent.filter((q) => classify(q) === intent).length
    return { kind: 'reply', intent, ...cannedReply(intent, n, priorQuestions) }
}

/**
 * A fixed reply for an intent, the n-th variant (repeats get the next one),
 * with follow-up questions. Also used by the handler for `nomatch`.
 */
export function cannedReply(intent, n = 0, priorQuestions = []) {
    if (intent === 'compensation') return { reply: pick(REPLIES.compensation, n), followUps: RECRUITER_FOLLOW_UPS }
    const lead = LEAD_QUESTION[intent]
    // Rotate by the conversation length, so "hi" then "thanks" then "ok" each
    // offer different questions.
    const starters = OFFERS_STARTERS.has(intent) || lead ? starterFollowUps(priorQuestions, priorQuestions.length) : []
    return {
        reply: pick(REPLIES[intent], n),
        followUps: lead ? [lead, ...starters.filter((q) => q !== lead)].slice(0, 3) : starters,
    }
}

// ── "You" meaning Gaurav (D-112) ──────────────────────────────────────────
// Visitors often talk to the assistant as if it were Gaurav: "why should I
// hire you?", "what are your skills?". For searching, "you/your" becomes
// "Gaurav/Gaurav's" when the question is about his work, skills or hiring.
// "Who are you?" or "are you a bot?" are about the assistant and are answered
// before this by the conversation layer.
const ABOUT_HIS_WORK = /\b(hire|hiring|abilit\w*|capabilit\w*|skills?|strengths?|weakness\w*|experience|projects?|built|build|work(ed|ing)?|resume|cv|role|qualif\w*|good at|fit|engineer|developer|scientist|analyst|offer|bring|background|education|stud(y|ied|ying)|learn\w*|know|stack|portfolio|internships?|achievements?|goals?|available|availability|freelanc\w*|team|expert\w*|speciali[sz]\w*|best at|tech(nologies)?|languages?|tools?|certificat\w*|hackathons?|services?)\b/i
export function aboutGaurav(text) {
    const raw = String(text || '')
    // "Tell me about yourself", "introduce yourself": the classic opener means Gaurav.
    if (/\b(tell me about|introduce|describe|talk about)\s+(yourself|urself|your ?self)\b/i.test(raw)) return 'Tell me about Gaurav.'
    if (!/\b(you|your|yours|yourself|u|ur)\b/i.test(raw) || !ABOUT_HIS_WORK.test(raw)) return raw
    return raw
        .replace(/\byourself\b/gi, 'Gaurav')
        .replace(/\b(your|ur|yours)\b/gi, 'Gaurav’s')
        .replace(/\b(you|u)\b/gi, 'Gaurav')
}

// ── Follow-up questions ───────────────────────────────────────────────────

// Not "he/his/him": on this site they mean Gaurav ("what are his most
// important projects?" is a new question, not about the last answer).
const ANAPHORA = /\b(it|its|it's|this|that|these|those|they|them|their|same|one|ones|first|second|third|last|previous|above|former|latter|more|else|also|too|which one)\b/i

/**
 * Does this question lean on the previous turn ("what stack did it use?",
 * "and the second one?")? Short questions and pronouns without a named thing
 * count; a fresh, specific question doesn't.
 */
export function isFollowUp(question) {
    const words = normalise(question).split(' ').filter((w) => w.length > 2)
    return words.length <= 3 || ANAPHORA.test(question) || CONTINUATION.test(question) || DEFINITE.test(question)
}

// "and who was on the team?", "what about the price?", "so how long did it take?"
const CONTINUATION = /^\s*(and|so|but|also|then|plus|what about|how about|what of)\b/i
// "the team", "the stack": a thing already being talked about.
const DEFINITE = /\bthe (team|stack|tech|project|app|event|hackathon|internship|course|price|cost|service|post|article|result|outcome|demo|code|repo|role|problem|idea)\b/i
