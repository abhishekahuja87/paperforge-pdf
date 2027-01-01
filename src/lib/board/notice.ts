
import { bool, isRecord, num, oneOf, str } from '../screens/read';
import { lookById, lookForTheme } from './looks';
import { newId } from './menu';
import { SHAPES, type NoticeShape } from './noticeShow';
import type { NoticeScene, SizeStep } from './paint';

/** The notice board: notices with dates, ready notices and ready boards. No screen code here. */
export interface Notice { id: string; tag: string; title: string; body: string; picture: string; /** The photo or video fills the whole screen, with the words over it. */ whole: boolean; look: string; from: string; to: string; video: string; /** How it is built: a cutting, headlines, a countdown and more. */ shape: NoticeShape; /** The day a countdown runs to, and the words under the number. */ day: string; unit: string }
export interface NoticeBoard { name: string; items: Notice[]; /** One design for all notices, or each its own. */ one: boolean; look: string; seconds: number; text: SizeStep; ticker: string; clock: boolean; logo: string; backdrop: string }
export const newNotice = (more: Partial<Notice> = {}): Notice => ({ id: newId(), tag: '', title: '', body: '', picture: '', whole: false, look: 'clean', from: '', to: '', video: '', shape: 'plain', day: '', unit: '', ...more });

export interface ReadyNotice { id: string; label: string; group: string; look: string; art: string; tag: string; title: string; body: string; shape: NoticeShape; /** Days from now, for a countdown. */ days: number }
const R = (id: string, label: string, group: string, look: string, art: string, tag: string, title: string, body: string, shape: NoticeShape = 'plain', days = 0): ReadyNotice => ({ id, label, group, look, art, tag, title, body, shape, days });
const SCHOOL = 'School', HOME = 'Society and building', WORK = 'Office and shop', JOY = 'Wishes and festivals', HEALTH = 'Clinic and safety', NEWS = 'News and press', SOON = 'Coming soon', DAY = 'Today and lists', ONE = 'One picture or word', PEOPLE = 'People', EVENT = 'Events and community', WORDS = 'Words of the day', GUEST = 'Hotel, gym and store';
export const READY_NOTICES: ReadyNotice[] = [
  R('press', "In the newspaper", NEWS, 'cork', 'people', "In the news", "We are in the newspaper", "Write the name of the paper and the date", 'press'),
  R('pressaward', "Award in the press", NEWS, 'goldnight', 'trophy', "Proud moment", "Our award made the news", "Thank you for your trust", 'press'),
  R('online', "Seen online or on TV", NEWS, 'splitblue', 'tv', "As seen on", "We were on television", "Add a picture from the show", 'press'),
  R('todaynews', "Today’s news", NEWS, 'clean', 'megaphone', "Today’s news", "Write the main headline of the day here", "Second headline\nThird headline\nWeather: sunny, 28 degrees", 'news'),
  R('companynews', "Company news", NEWS, 'office', 'building', "Company news", "Our new office opens on Monday", "Five new colleagues join us\nTown hall on Friday, 4 pm\nNew travel form from this week", 'news'),
  R('schoolnews', "School news", NEWS, 'notebook', 'gradcap', "School news", "Our team reached the final", "Art exhibition in the hall\nLibrary open until 5 pm\nNew school bus on route 3", 'news'),
  R('localnews', "Village or town news", NEWS, 'fresh', 'megaphone', "Local news", "Road work starts on Main Street", "Health camp on Sunday\nWater supply from 6 am to 8 am\nOffice open until 5 pm", 'news'),
  R('result', "Match result", NEWS, 'boldprice', 'ball', "Result", "We won 3 to 1", "Well played, team", 'big'),
  R('newrule', "New rule", NEWS, 'ember', 'info', "Please note", "Visitors need a pass from Monday", "Ask for it at the gate\nBring a photo ID\nIt is free", 'news'),
  R('opening', "Opening soon", SOON, 'sunburst', 'store', "Coming soon", "Our new shop opens", "Main Market, 11 am. Sweets for everyone.", 'soon', 12),
  R('launch', "New product launch", SOON, 'midnight', 'star', "Something big", "A new product is coming", "Be here first", 'soon', 7),
  R('examcount', "Days to the exam", SOON, 'notebook', 'book', "Exams", "Final exams begin", "A little every day is enough", 'soon', 30),
  R('weddingcount', "Days to the wedding", SOON, 'blushgold', 'ring', "Save the date", "Name and Name", "We cannot wait to see you", 'soon', 45),
  R('festcount', "Days to a festival", SOON, 'toran', 'diya', "Get ready", "Festival celebration", "Main hall, 6 pm. Bring your family.", 'soon', 10),
  R('salecount', "Sale starts soon", SOON, 'ketchup', 'offer', "Mark the day", "The big sale starts", "First 50 customers get a gift", 'soon', 5),
  R('tripcount', "Days to the trip", SOON, 'ocean', 'suitcase', "Holiday", "We are going to the beach", "Pack your swimsuit", 'soon', 14),
  R('resultday', "Result day", SOON, 'office', 'calendar', "Result", "Results come out", "On the school website and this board", 'soon', 8),
  R('deadline', "Last date", SOON, 'red', 'clock', "Last date", "Hand in your form", "At the front desk before 5 pm", 'soon', 3),
  R('branch', "New branch", SOON, 'splitorange', 'building', "We are growing", "Our second branch opens", "Lake Road, next to the park", 'soon', 21),
  R('programme', "Today’s programme", DAY, 'splitblue', 'calendar', "Today", "Programme", "9:00 am - Welcome\n9:30 am - Opening talk\n11:00 am - Tea break\n11:30 am - Workshops\n1:00 pm - Lunch", 'list'),
  R('agenda', "Meeting agenda", DAY, 'office', 'meeting', "Meeting room 1", "Agenda", "10:00 - Last month\n10:20 - New orders\n10:40 - Problems and ideas\n11:00 - Next steps", 'list'),
  R('visitors', "Visitors today", DAY, 'marble', 'people', "Welcome", "Our visitors today", "10:00 am - Name, company\n12:00 noon - Name, company\n3:00 pm - Name, company", 'list'),
  R('roster', "Who is on duty", DAY, 'clinic', 'people', "Today", "On duty", "Front desk - Name one\nFirst floor - Name two\nNight - Name three", 'list'),
  R('birthdays', "Birthdays this month", DAY, 'balloonsky', 'cake', "This month", "Happy Birthday", "3 March - Name one\n11 March - Name two\n19 March - Name three\n27 March - Name four", 'list'),
  R('timetable', "Class timetable", DAY, 'chalk', 'book', "Class 6", "Timetable", "8:00 - English\n8:45 - Maths\n9:30 - Science\n10:15 - Break\n10:30 - History\n11:15 - Art", 'list'),
  R('bus', "Bus timings", DAY, 'flap', 'bus', "", "Bus timings", "Bus 1 - 7:10 am, North side\nBus 2 - 7:20 am, Lake road\nBus 3 - 7:30 am, City centre\nBus 4 - 7:45 am, Airport road", 'list'),
  R('mess', "Food today", DAY, 'kraft', 'thali', "Today", "What is cooking", "Breakfast - Idli and chutney\nLunch - Dal, rice, salad\nTea - Biscuits\nDinner - Roti and paneer", 'list'),
  R('service', "Prayer or service times", DAY, 'jali', 'temple', "Everyone is welcome", "Timings today", "Morning - 6:30 am\nNoon - 12:00\nEvening - 7:00 pm", 'list'),
  R('chores', "Jobs at home", DAY, 'pastel', 'house', "Our home", "Who does what", "Mum - Plants\nDad - Kitchen\nName - Feed the dog\nName - Set the table", 'list'),
  R('rules', "House rules", DAY, 'slate', 'info', "", "Good to know", "Keep the noise low after 10 pm\nSwitch off lights and fans\nKeep the gate closed\nEnjoy your stay", 'list'),
  R('fire', "In an emergency", DAY, 'alert', 'flame', "Emergency", "What to do", "Stay calm\nUse the stairs, not the lift\nGo to the meeting point\nCall for help", 'list'),
  R('onepicture', "Only your picture", ONE, 'midnight', 'camera', "", "", "", 'photo'),
  R('picturecaption', "Picture with one line", ONE, 'goldnight', 'camera', "", "Write one line here", "and a second one", 'photo'),
  R('scan', "Your QR code to scan", ONE, 'clean', 'phone', "", "Scan to follow us", "Your QR code stands here", 'photo'),
  R('open', "Open", ONE, 'garden', 'store', "", "Open", "Come in", 'big'),
  R('back', "Back in 10 minutes", ONE, 'sunburst', 'clock', "Sorry we missed you", "Back in 10 minutes", "", 'big'),
  R('closedbig', "Closed", ONE, 'red', 'lock', "", "Closed", "Open again tomorrow at 10 am", 'big'),
  R('soldout', "Sold out", ONE, 'ketchup', 'basket', "Today", "Sold out", "Fresh again tomorrow morning", 'big'),
  R('queue', "Please queue here", ONE, 'ocean', 'people', "", "Please wait here", "We will call you", 'big'),
  R('thanks', "Thank you", ONE, 'blushgold', 'heart', "", "Thank you", "For a wonderful year together", 'big'),
  R('parkingfull', "Parking is full", ONE, 'boldprice', 'car', "Parking", "Full", "Please use the second gate", 'big'),
  R('recording', "Quiet, recording", ONE, 'ember', 'silence', "", "Quiet please", "Recording is on", 'big'),
  R('star', "Star of the month", PEOPLE, 'goldnight', 'star', "Star of the month", "Name of the person", "For helping every customer with a smile", 'person'),
  R('topper', "School topper", PEOPLE, 'royalblue', 'gradcap', "Our topper", "Name of the student", "98% in the final exams", 'person'),
  R('newmember', "New in the team", PEOPLE, 'splitblue', 'people', "Say hello", "Welcome, Name", "New in the design team. Third floor, near the window.", 'person'),
  R('meetdoctor', "Meet the doctor", PEOPLE, 'clinic', 'stethoscope', "Meet our doctor", "Dr. Name", "Children’s doctor. Monday to Friday, 10 am to 1 pm.", 'person'),
  R('speaker', "Guest speaker", PEOPLE, 'plum', 'megaphone', "Guest speaker", "Name of the speaker", "Today, 3 pm, main hall", 'person'),
  R('player', "Player of the match", PEOPLE, 'fruity', 'ball', "Player of the match", "Name of the player", "72 runs in 48 balls", 'person'),
  R('memory', "In loving memory", PEOPLE, 'marble', 'flower', "In loving memory", "Name of the person", "Always in our hearts", 'person'),
  R('baby', "New baby", PEOPLE, 'pastel', 'baby', "It is here", "A little star is born", "Mother and baby are well", 'person'),
  R('retire', "Retirement", PEOPLE, 'kraft', 'heart', "Thank you", "30 years with us", "We wish you a happy new chapter, Name", 'person'),
  R('couple', "Wedding welcome", PEOPLE, 'toran', 'ring', "Welcome to the wedding of", "Name and Name", "Please take a seat. Dinner from 8 pm.", 'person'),
  R('anniversary', "Anniversary", PEOPLE, 'blushgold', 'cake', "25 years together", "Happy Anniversary", "To the best mum and dad", 'person'),
  R('volunteer', "Thank a volunteer", PEOPLE, 'leaf', 'heart', "Thank you", "Name of the volunteer", "100 hours of help this year", 'person'),
  R('workshop', "Workshop or class", EVENT, 'lagoon', 'pencil', "Free workshop", "Learn to paint in one hour", "Saturday, 11 am. Colours and paper are here.", 'plain'),
  R('culture', "Cultural evening", EVENT, 'neon', 'music', "Tonight", "Music and dance evening", "7 pm, open stage. Entry is free.", 'plain'),
  R('bookfair', "Book fair", EVENT, 'bright', 'book', "This week", "Book fair", "Hall 2, 10 am to 6 pm", 'plain'),
  R('tournament', "Tournament", EVENT, 'fruity', 'cricket', "Sunday", "Cricket tournament", "8:00 am - Team A and Team B\n10:00 am - Team C and Team D\n2:00 pm - Final\n4:00 pm - Prizes", 'list'),
  R('cleanup', "Clean-up day", EVENT, 'leaf', 'broom', "Join us", "Let us clean our street", "Sunday, 7 am, at the main gate. Gloves are ready.", 'plain'),
  R('vote', "Voting day", EVENT, 'tricolour', 'tick', "Your voice counts", "Please vote", "Bring your ID", 'big'),
  R('donate', "Collection drive", EVENT, 'mintawning', 'box', "Please give", "Warm clothes for winter", "Leave them in the box at the reception", 'plain'),
  R('lost', "Lost and found", EVENT, 'taco', 'key', "Lost and found", "Found: a bunch of keys", "Ask at the security desk", 'plain'),
  R('movie', "Film night", EVENT, 'ember', 'film', "Tonight", "Film night", "8 pm on the terrace. Bring a blanket.", 'plain'),
  R('conference', "Conference room guide", EVENT, 'blueblocks', 'pin', "This way", "Where to go", "Hall A - Opening talk\nHall B - Workshops\nRoom 3 - Press\nGround floor - Food", 'list'),
  R('quoteday', "Quote of the day", WORDS, 'plum', 'book', "Quote of the day", "Well begun is half done", "An old saying", 'quote'),
  R('wordday', "Word of the day", WORDS, 'chalk', 'book', "Word of the day", "Curious", "Wanting to know more about something", 'quote'),
  R('tip', "Tip of the day", WORDS, 'pastel', 'bulb', "Tip of the day", "Drink a glass of water before every meeting", "Your head will thank you", 'quote'),
  R('motto', "Our promise", WORDS, 'office', 'thumb', "Our promise", "We call you back the same day", "The whole team", 'quote'),
  R('review', "What a customer said", WORDS, 'lagoon', 'star', "From a customer", "Write here what they told you, in their own words", "Name of the customer", 'quote'),
  R('verse', "Verse of the day", WORDS, 'jali', 'namaste', "Verse of the day", "Write a verse or a prayer here", "Where it is from", 'quote'),
  R('fact', "Did you know?", WORDS, 'bright', 'question', "Did you know?", "Honey bees dance to show others the way to flowers", "Ask your teacher why", 'quote'),
  R('slogan', "Safety slogan", WORDS, 'alert', 'warning', "Think first", "Your family is waiting for you at home", "Work safely today", 'quote'),
  R('breakfast', "Hotel breakfast", GUEST, 'marble', 'coffee', "Good morning", "Breakfast is ready", "7 am to 10:30 am, ground floor", 'plain'),
  R('checkout', "Check-out time", GUEST, 'goldnight', 'key', "Dear guests", "Check-out is at 11 am", "Need more time? Ask at the desk.", 'plain'),
  R('pool', "Pool rules", GUEST, 'ocean', 'swim', "Swimming pool", "Before you swim", "Take a shower first\nNo running\nChildren only with an adult\nOpen 7 am to 9 pm", 'list'),
  R('gymclass', "Gym classes", GUEST, 'ember', 'dumbbell', "Today", "Classes", "6:30 am - Yoga\n8:00 am - Strength\n6:00 pm - Dance\n7:30 pm - Boxing", 'list'),
  R('challenge', "Gym challenge", GUEST, 'boldprice', 'dumbbell', "This month", "10,000 steps a day", "Write your name on the list", 'big'),
  R('feedback', "Ask for a review", GUEST, 'juice', 'thumb', "How was it?", "Tell us how we did", "Two minutes of your time help us a lot", 'plain'),
  R('newarrival', "New arrivals", GUEST, 'blushgold', 'dress', "Just in", "The new collection is here", "First floor, next to the stairs", 'plain'),
  R('returns', "Exchange and return", GUEST, 'clean', 'shirt', "", "Exchange and return", "Within 7 days\nWith the bill\nTags still on\nNot for offers", 'list'),

  R('welcome', 'Welcome', JOY, 'toran', 'namaste', '', 'Welcome', 'We are happy to have you here'),
  R('birthday', 'Birthday', JOY, 'balloonsky', 'cake', 'Birthday', 'Happy Birthday, Ananya!', 'Many happy returns of the day from all of us'),
  R('congrats', 'Congratulations', JOY, 'goldnight', 'trophy', 'Congratulations', 'Well done, Rohan!', 'First place in the district science competition'),
  R('diwali', 'Diwali', JOY, 'diwali', 'diya', '', 'Happy Diwali', 'May your home be full of light and joy'),
  R('holi', 'Holi', JOY, 'holi', 'flower', '', 'Happy Holi', 'Wishing you a safe and colourful day'),
  R('eid', 'Eid', JOY, 'eid', 'moon', '', 'Eid Mubarak', 'Peace and happiness to you and your family'),
  R('christmas', 'Christmas', JOY, 'christmas', 'tree', '', 'Merry Christmas', 'Warm wishes to everyone'),
  R('newyear', 'New Year', JOY, 'midnight', 'firework', '', 'Happy New Year', 'Good health and success in the year ahead'),
  R('nationalday', 'National day', JOY, 'tricolour', 'flag', '', 'Happy Independence Day', 'Flag hoisting at 8 am in the main ground. Everyone is welcome.'),
  R('party', 'Party or farewell', JOY, 'confetti', 'balloons', 'You are invited', 'Farewell party', 'Friday, 5 pm, main hall'),

  R('thought', 'Thought for the day', SCHOOL, 'chalk', 'book', 'Thought for the day', 'Small steps every day become big results', ''),
  R('exam', 'Exams', SCHOOL, 'notebook', 'book', 'Exams', 'Half-yearly exams start on Monday', 'Bring your hall ticket. Reach school by 8:30 am.'),
  R('ptm', 'Parents meeting', SCHOOL, 'splitblue', 'meeting', 'For parents', 'Parent teacher meeting', 'Saturday, 9 am to 12 noon, in your child’s classroom'),
  R('holiday', 'Holiday', SCHOOL, 'juice', 'calendar', 'Holiday', 'School closed on Friday', 'Classes start again on Monday at the usual time'),
  R('sports', 'Sports day', SCHOOL, 'fresh', 'ball', 'Sports day', 'Annual sports day', 'Thursday, 8 am, school ground. Come in your house colours.'),
  R('admission', 'Admissions open', SCHOOL, 'splitorange', 'gradcap', 'Admissions', 'Admissions are open', 'Forms at the school office, 9 am to 2 pm'),
  R('fees', 'Fees', SCHOOL, 'office', 'money', 'Fees', 'Please pay the fees by the 10th', 'At the office or online. Thank you.'),
  R('annual', 'Annual day', SCHOOL, 'neon', 'music', 'Annual day', 'Music, dance and drama', 'Saturday, 6 pm, school auditorium'),

  R('water', 'Water supply', HOME, 'ocean', 'water', 'Water', 'No water on Sunday, 10 am to 2 pm', 'The tank will be cleaned. Please store enough water.'),
  R('power', 'Power cut', HOME, 'boldprice', 'power', 'Electricity', 'Power off on Tuesday, 11 am to 1 pm', 'Maintenance work by the electricity company'),
  R('lift', 'Lift repair', HOME, 'splitblue', 'lift', 'Lift', 'Lift 2 is under repair', 'Please use Lift 1. Sorry for the trouble.'),
  R('agm', 'Society meeting', HOME, 'office', 'meeting', 'Meeting', 'General body meeting', 'Sunday, 11 am, clubhouse. Please send one member from each flat.'),
  R('parking', 'Parking', HOME, 'clean', 'car', 'Parking', 'Please park only in your own slot', 'Visitors: use the marked area near the gate'),
  R('garbage', 'Garbage', HOME, 'garden', 'bin', 'Keep it clean', 'Separate wet and dry waste', 'Collection every morning, 7 am to 9 am'),
  R('maintenance', 'Maintenance dues', HOME, 'kraft', 'money', 'Reminder', 'Maintenance is due by the 10th', 'Please pay online or at the society office'),

  R('offer', 'Sale or offer', WORK, 'sunburst', 'offer', 'Offer', 'Flat 20% off this weekend', 'On all items. Ask at the counter.'),
  R('hours', 'New timings', WORK, 'splitorange', 'clock', 'Timings', 'Open every day, 10 am to 9 pm', 'Sunday open till 6 pm'),
  R('hiring', 'We are hiring', WORK, 'midnight', 'megaphone', 'Jobs', 'We are hiring', 'Sales staff and delivery partners. Talk to the manager.'),
  R('wifi', 'Guest Wi-Fi', WORK, 'clean', 'wifi', 'Wi-Fi', 'Free Wi-Fi for guests', 'Network: Guest. Ask us for the password.'),
  R('guest', 'Welcome a visitor', WORK, 'marble', 'flower', 'Welcome', 'Welcome, Mr. Kapoor and team', 'Meeting room 2, first floor'),
  R('target', 'Team result', WORK, 'splitblue', 'trophy', 'Our month', '1,250 orders delivered', 'Thank you, team. The best month so far.'),
  R('closed', 'Closed today', WORK, 'red', 'calendar', 'Please note', 'We are closed today', 'Open again tomorrow at 10 am'),

  R('silence', 'Silence please', HEALTH, 'clinic', 'silence', '', 'Silence please', 'Keep your phone on silent. Thank you.'),
  R('doctor', 'Doctor timings', HEALTH, 'clinic', 'stethoscope', 'OPD', 'Doctor available 10 am to 2 pm', 'Evening: 5 pm to 8 pm. Sunday closed.'),
  R('blood', 'Blood donation', HEALTH, 'red', 'heart', 'Camp', 'Blood donation camp', 'Sunday, 9 am to 3 pm. One donation can save lives.'),
  R('vaccine', 'Health check', HEALTH, 'mintawning', 'health', 'Free', 'Free health check', 'Blood pressure and sugar test, Saturday, 8 am to 11 am'),
  R('wetfloor', 'Wet floor', HEALTH, 'alert', 'warning', '', 'Careful, wet floor', 'Please walk slowly'),
  R('safety', 'Safety', HEALTH, 'alert', 'megaphone', 'Fire drill', 'Fire drill today at 11 am', 'Leave by the stairs. Do not use the lift.'),
];
export const readyById = (id: string): ReadyNotice | undefined => READY_NOTICES.find((r) => r.id === id);
export const fromReady = (ready: ReadyNotice): Notice => newNotice({ tag: ready.tag, title: ready.title, body: ready.body, picture: `art:${ready.art}`, look: ready.look, shape: ready.shape, day: ready.days ? dayOf(new Date(Date.now() + ready.days * 86400000)) : '' });

const WORKDAY = 'School and work', PUBLIC = 'Public places', MOMENT = 'News and moments', FAMILY = 'Home and family';
export const BOARD_GROUPS: string[] = [WORKDAY, PUBLIC, MOMENT, FAMILY];
export interface BoardStarter { id: string; group: string; label: string; hint: string; name: string; ticker: string; notices: string[] }
export const BOARD_STARTERS: BoardStarter[] = [
  { id: 'school', group: WORKDAY, label: 'School', hint: 'Thought for the day, exams, a birthday and the parents meeting.', name: 'School notice board', ticker: 'School office open 8 am to 2 pm', notices: ['thought', 'exam', 'birthday', 'ptm'] },
  { id: 'society', group: PUBLIC, label: 'Housing society', hint: 'Water, meeting, parking and garbage notices.', name: 'Society notice board', ticker: 'Security desk: dial 9 from the intercom', notices: ['water', 'agm', 'parking', 'garbage'] },
  { id: 'office', group: WORKDAY, label: 'Office', hint: 'A visitor, the team result, a birthday and Wi-Fi.', name: 'Office notice board', ticker: '', notices: ['guest', 'target', 'birthday', 'wifi'] },
  { id: 'clinic', group: PUBLIC, label: 'Clinic or hospital', hint: 'Doctor timings, silence and a health check.', name: 'Clinic notice board', ticker: 'Emergency: ask at the front desk', notices: ['doctor', 'silence', 'vaccine', 'blood'] },
  { id: 'shop', group: PUBLIC, label: 'Shop window', hint: 'An offer, the timings and a job notice.', name: 'Shop notice board', ticker: 'Free home delivery nearby', notices: ['offer', 'hours', 'hiring'] },
  { id: 'college', group: WORKDAY, label: 'College', hint: 'Annual day, sports day, exams and congratulations.', name: 'College notice board', ticker: '', notices: ['annual', 'sports', 'exam', 'congrats'] },
  { id: 'festival', group: FAMILY, label: 'Festival greetings', hint: 'Welcome and festival wishes for a lobby.', name: 'Festival greetings', ticker: '', notices: ['welcome', 'diwali', 'newyear'] },
  { id: 'safety', group: WORKDAY, label: 'Factory or site safety', hint: 'Fire drill, wet floor and power notices.', name: 'Safety board', ticker: 'Safety first: helmet and shoes at all times', notices: ['safety', 'wetfloor', 'power'] },
  { id: 'press', group: MOMENT, label: "In the newspaper", hint: "Your cutting on a pin board, then a thank you.", name: "In the news", ticker: "", notices: ['press','pressaward','thanks'] },
  { id: 'news', group: MOMENT, label: "News of the day", hint: "Headlines, a fact and the quote of the day.", name: "Today", ticker: "", notices: ['todaynews','fact','quoteday'] },
  { id: 'soon', group: MOMENT, label: "Something big is coming", hint: "A countdown to the day, and what to expect.", name: "Coming soon", ticker: "", notices: ['launch','opening','branch'] },
  { id: 'picture', group: MOMENT, label: "One picture only", hint: "Your picture on the whole screen, nothing cut off. Add more for a slide show.", name: "My pictures", ticker: "", notices: ['onepicture'] },
  { id: 'huge', group: MOMENT, label: "One huge word", hint: "Open, closed or back in ten minutes, readable from across the street.", name: "Sign", ticker: "", notices: ['open','back','closedbig'] },
  { id: 'reception', group: WORKDAY, label: "Company reception", hint: "Visitors, company news, the star of the month and a promise.", name: "Reception", ticker: "", notices: ['visitors','companynews','star','motto'] },
  { id: 'event', group: PUBLIC, label: "Event or conference", hint: "The programme, the halls and the speaker.", name: "Event board", ticker: "", notices: ['programme','conference','speaker'] },
  { id: 'hotel', group: PUBLIC, label: "Hotel or guest house", hint: "Breakfast, pool rules and check-out.", name: "For our guests", ticker: "Reception: dial 9", notices: ['breakfast','pool','checkout'] },
  { id: 'gym', group: PUBLIC, label: "Gym or sports club", hint: "Classes, the challenge and the player of the match.", name: "Gym board", ticker: "", notices: ['gymclass','challenge','player'] },
  { id: 'faith', group: PUBLIC, label: "Temple, church or mosque", hint: "Times, a verse and the next celebration.", name: "Welcome", ticker: "Everyone is welcome", notices: ['service','verse','festcount'] },
  { id: 'town', group: PUBLIC, label: "Town or village office", hint: "Local news, the last date and a clean-up day.", name: "Town notice board", ticker: "", notices: ['localnews','deadline','cleanup'] },
  { id: 'wedding', group: FAMILY, label: "Wedding", hint: "Welcome, the days to go and the programme.", name: "Wedding", ticker: "", notices: ['couple','weddingcount','thanks'] },
  { id: 'home', group: FAMILY, label: "Family board", hint: "Jobs at home, food today and the next trip.", name: "Our home", ticker: "", notices: ['chores','mess','tripcount'] },
  { id: 'memory', group: FAMILY, label: "In loving memory", hint: "A photo and a few kind words, calm and simple.", name: "In loving memory", ticker: "", notices: ['memory'] },
];
export const fromBoardStarter = (starter: BoardStarter, keep?: NoticeBoard): NoticeBoard => ({ look: 'splitblue', seconds: 10, text: 'm', clock: true, logo: '', backdrop: '', ...keep, one: false, name: starter.name, ticker: starter.ticker, items: starter.notices.map((id) => fromReady(readyById(id)!)) });
/** Every notice is still one of ours, word for word, so nothing of the person is lost when another board is picked. */
export const isOurs = (board: NoticeBoard): boolean => board.items.every((item) => !item.video && (!item.picture || item.picture.startsWith('art:')) && READY_NOTICES.some((r) => r.title === item.title && r.body === item.body));
export const boardStarterOf = (board: NoticeBoard): string => BOARD_STARTERS.find((s) => s.notices.length === board.items.length && s.notices.every((id, i) => { const r = readyById(id)!, item = board.items[i]!; return r.title === item.title && r.body === item.body; }))?.id ?? '';

/** Today as "2026-12-30" in the time of this device, the same form a date field gives. */
export const dayOf = (now: Date): string => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
export const dayState = (item: Notice, today: string): 'on' | 'early' | 'over' => (item.from && today < item.from ? 'early' : (item.to && today > item.to) || (item.shape === 'soon' && item.day && today > item.day) ? 'over' : 'on');
/** Whole days from today to a day, or nothing when no day is set. */
export const daysTo = (day: string, today: string): number | undefined => (day ? Math.round((Date.parse(`${day}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000) : undefined);
export const hasWords = (item: Notice): boolean => !!(item.title.trim() || item.body.trim() || item.picture || item.video);
export function noticeScene(item: Notice, board: Pick<NoticeBoard, 'one' | 'look' | 'seconds' | 'text' | 'logo' | 'backdrop'>, video?: HTMLVideoElement, today = ''): NoticeScene {
  return { kind: 'notice', look: board.one ? board.look : item.look, seconds: video?.duration ? Math.min(180, Math.max(3, Math.round(video.duration * 10) / 10)) : board.seconds, text: board.text, logo: board.logo || undefined, backdrop: board.backdrop || undefined, tag: item.tag.trim(), title: item.title.trim(), body: item.body.trim(), picture: video ? '' : item.picture, video, whole: item.whole, ...(item.shape === 'plain' ? {} : { shape: item.shape }), ...(item.shape === 'soon' ? { day: item.day || undefined, days: today ? daysTo(item.day, today) : undefined, unit: item.unit.trim() || undefined } : {}) };
}

// ---- Reading saved boards, also those of the first version ----
export function readNotices(value: unknown): NoticeBoard | null {
  if (!isRecord(value)) return null; const list = Array.isArray(value.items) ? value.items : Array.isArray(value.rows) ? value.rows : null; if (!list) return null;
  const old = !Array.isArray(value.items), base = old ? lookForTheme(str(value.theme)) : lookById(str(value.look, 'splitblue')).id;
  const items = list.filter(isRecord).map((n) => newNotice({ id: str(n.id) || newId(), tag: str(n.tag), title: str(n.title), body: str(n.body) || str(n.text), picture: str(n.picture) || str(n.image), whole: bool(n.whole, false), look: old ? (str(n.theme) ? lookForTheme(str(n.theme)) : base) : lookById(str(n.look)).id, from: str(n.from), to: str(n.to), shape: oneOf(n.shape, SHAPES.map((x) => x.id), 'plain'), day: str(n.day), unit: str(n.unit) }));
  if (!items.length) return null;
  return { name: str(value.name, 'Notice board'), items, one: bool(value.one, false), look: base, seconds: Math.min(300, Math.max(3, num(value.seconds, 10))), text: oneOf(value.text, ['s', 'm', 'l'], 'm'), ticker: str(value.ticker), clock: bool(value.clock, true), logo: str(value.logo), backdrop: str(value.backdrop) };
}
