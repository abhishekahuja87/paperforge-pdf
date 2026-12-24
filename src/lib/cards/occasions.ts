import type { MotifId } from './motifs';

export interface Occasion { id: string; label: string; greeting: string; motif: MotifId; ideas: string[] }

/** Greetings are written in English letters (some in Hindi words written in English letters), because the PDF fonts cannot show Hindi script. */
export const OCCASIONS: Occasion[] = [
  { id: 'birthday', label: 'Birthday', greeting: 'Happy Birthday!', motif: 'cake', ideas: ['Wishing you a day full of cake, laughter and presents.', 'Another year older and so much more fun. Happy Birthday!', 'Janamdin Mubarak! May all your wishes come true.'] },
  { id: 'diwali', label: 'Diwali', greeting: 'Happy Diwali!', motif: 'diya', ideas: ['May your home be full of light, sweets and smiles. Shubh Deepawali!', 'Wishing you a bright and happy Diwali.', 'Light a diya, share a sweet and have a wonderful Diwali.'] },
  { id: 'rakhi', label: 'Raksha Bandhan', greeting: 'Happy Raksha Bandhan', motif: 'rakhi', ideas: ['To the best brother in the world. Happy Rakhi!', 'To my wonderful sister. Thank you for always being there.', 'Rakshabandhan ki shubhkamnayein!'] },
  { id: 'holi', label: 'Holi', greeting: 'Happy Holi!', motif: 'splash', ideas: ['May your life be full of colour. Holi hai!', 'Wishing you a very colourful and happy Holi.', 'Bura na mano, Holi hai!'] },
  { id: 'eid', label: 'Eid', greeting: 'Eid Mubarak!', motif: 'crescent', ideas: ['Wishing you joy, peace and lots of sweet sewaiyan. Eid Mubarak!', 'May this Eid bring happiness to your home.', 'Eid Mubarak to you and your family.'] },
  { id: 'christmas', label: 'Christmas', greeting: 'Merry Christmas!', motif: 'tree', ideas: ['Wishing you a Christmas full of joy and cake.', 'Merry Christmas and a Happy New Year!', 'Warm wishes to you and your family this Christmas.'] },
  { id: 'newyear', label: 'New Year', greeting: 'Happy New Year!', motif: 'firework', ideas: ['Wishing you a year full of happy days.', 'New year, new fun. Happy New Year!', 'May every month of this year bring you something good.'] },
  { id: 'mothers', label: "Mother's Day", greeting: "Happy Mother's Day", motif: 'flower', ideas: ['Thank you for all the hugs and for the yummy food.', 'You are the best mum in the world.', 'Maa, you make every day special.'] },
  { id: 'fathers', label: "Father's Day", greeting: "Happy Father's Day", motif: 'medal', ideas: ['You are my hero. Happy Father\'s Day!', 'Thank you for helping me with everything.', 'Papa, you are the best!'] },
  { id: 'teachers', label: "Teachers' Day", greeting: "Happy Teachers' Day", motif: 'book', ideas: ['Thank you for teaching us so patiently.', 'You make learning fun. Happy Teachers\' Day!', 'Thank you, teacher, for helping me grow.'] },
  { id: 'thanks', label: 'Thank you', greeting: 'Thank You!', motif: 'heart', ideas: ['Thank you so much. It was very kind of you.', 'I really liked your gift. Thank you!', 'Thanks for being such a good friend.'] },
  { id: 'getwell', label: 'Get well soon', greeting: 'Get Well Soon!', motif: 'sun', ideas: ['Thinking of you. Please rest and get well soon.', 'Sending you sunshine and a big hug.', 'Hope you feel better very soon.'] },
  { id: 'congrats', label: 'Congratulations', greeting: 'Congratulations!', motif: 'trophy', ideas: ['Well done! We are so proud of you.', 'You worked hard and it shows. Congratulations!', 'Hip hip hurray! Well done.'] },
  { id: 'anniversary', label: 'Anniversary', greeting: 'Happy Anniversary!', motif: 'heart', ideas: ['Wishing you many more happy years together.', 'Two hearts, one home. Happy Anniversary!', 'May your love grow every year.'] },
  { id: 'goodluck', label: 'Good luck', greeting: 'Good Luck!', motif: 'star', ideas: ['You can do it. Good luck for your exam!', 'Do your best and shine like a star.', 'Believe in yourself. We are cheering for you.'] },
  { id: 'newbaby', label: 'Welcome baby', greeting: 'Welcome, Little One!', motif: 'rainbow', ideas: ['Congratulations on your new baby.', 'A tiny new life and a big new joy.', 'Welcome to the world, little one.'] },
  { id: 'sankranti', label: 'Makar Sankranti', greeting: 'Happy Makar Sankranti!', motif: 'kite', ideas: ['May your life soar as high as a kite.', 'Wishing you sweet tilgul and a sunny day.', 'Til gul ghya, god god bola!'] },
  { id: 'friends', label: 'Friendship', greeting: 'Friends Forever!', motif: 'balloons', ideas: ['Thank you for being my friend.', 'Life is more fun with you around.', 'Best friends forever!'] },
];

export const occasionById = (id: string): Occasion => OCCASIONS.find((item) => item.id === id) ?? OCCASIONS[0];
