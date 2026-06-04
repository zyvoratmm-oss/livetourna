import { collection, addDoc, getDocs, query, where, deleteDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

const PC_TOURNAMENT_NAME = 'PC Olympiad';

const SPORTS: string[] = [
  'badminton', 'table_tennis', 'tennis', 'squash',
  'snooker', 'swimming', 'pickleball',
];

const TEAMS = [
  { name: 'Lanson Knights', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FLK.png?alt=media&token=92eee509-e874-4378-be35-c2f4e8d90329', jerseyColor: '#1e40af', captainName: 'Arunadithya SS', owners: ['Lankalingam M'] },
  { name: 'Asan Rockets', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FAR.png?alt=media&token=3111fcd8-6238-469c-a8bd-5c72ee31b231', jerseyColor: '#dc2626', captainName: 'Siddarth Sanghvi', owners: ['Kalyan Jayaprakash'] },
  { name: 'Jhaver Smashers', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FJS.png?alt=media&token=91506ec6-955b-45b4-bdc1-a4249e557c53', jerseyColor: '#7c3aed', captainName: 'Deepak Narayanan B', owners: ['Kapil Jhaver'] },
  { name: 'Kronos Super Kings', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FKSK.png?alt=media&token=48c7507e-eaef-4abd-acef-5e5407369eb8', jerseyColor: '#0891b2', captainName: 'Rajiv Sreekumar', owners: [] },
  { name: 'FVC United', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FFVC.png?alt=media&token=2268d1b2-103f-4a5b-97fc-ac64ea61a550', jerseyColor: '#16a34a', captainName: 'Suraiya Quazi', owners: [] },
  { name: 'Sreerosh Force', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FSF.png?alt=media&token=16591f8e-aac2-4e42-9294-a1217d8208e8', jerseyColor: '#b45309', captainName: 'Asrith Ram Logan', owners: ['Sreedharan Payani', 'Hiren Sreedharan'] },
  { name: 'SL Mavericks', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FMAV.png?alt=media&token=e66880df-2008-40a9-bc48-5984cd20bbcc', jerseyColor: '#be123c', captainName: 'Palani Vel N V S', owners: [] },
  { name: 'SR Dream Chasers', logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FSR%20Dreams%2001.png?alt=media&token=0f5672f9-b681-45ec-8bb2-8b99e1c48c59', jerseyColor: '#0369a1', captainName: 'Ankur Malhotra', owners: ['Shiv Kumar Poddar', 'Rajesh Chimandas'] },
];

const PLAYERS_BY_TEAM: Record<string, { name: string; photo: string }[]> = 
  {
  "Asan Rockets": [
    {
      name: "Kalyan Jayaprakash",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F176%20Kalyan%20Jayaprakash.jpeg?alt=media&token=aa5a6195-4b1d-43b1-9a25-9897ee2ef0c4"
    },
    {
      name: "Siddarth Sanghvi",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F054%20Siddarth%20Sanghvi.jpg?alt=media&token=9833af3f-25d0-42a3-8f90-4784c2e93e3f"
    },
    {
      name: "Nilesh Jain",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F083%20Nilesh%20jain.jpg?alt=media&token=f3f39e36-6087-42f9-b505-cccf527fd896"
    },
    {
      name: "Krish A Jain",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F007%20Krish%20a%20jain.jpg?alt=media&token=738296cc-0739-4335-be3d-06eca9eb54df"
    },
    {
      name: "Nishanth M",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F169%20Nishanth%20M.jpg?alt=media&token=8e7c7ff7-0800-464a-b9e9-1ec0c0a0089f"
    },
    {
      name: "Mustufa Shakir",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F029%20Mustufa%20Shakir.jpg?alt=media&token=0cebe064-bdcc-4164-a99a-3769484e7176"
    },
    {
      name: "Mohammed S Bhagat",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F134%20Mohammed%20Bhagat.jpg?alt=media&token=d91bd023-91c7-42b7-832a-00f3b6df3015"
    },
    {
      name: "S Anantesh",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F110%20S%20Anantesh.jpg?alt=media&token=89981525-b318-40d0-a9f5-116115e68c0d"
    },
    {
      name: "Siddharth Ravishankar",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F117%20Siddharth%20Ravishankar.jpg?alt=media&token=06a0f80a-cb5f-4dee-8001-1617136c5c02"
    },
    {
      name: "Khushiy Kriplani",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F003%20Khushiy.jpg?alt=media&token=e6229315-594d-4598-9354-a7e5b2f23db7"
    },
    {
      name: "Manisha Bhandari",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F081%20Manisha%20bhandari.jpg?alt=media&token=b102de87-d555-439b-b053-3e564440d0f1"
    },
    {
      name: "Adil Cassim",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F088%20Adil%20cassim.jpg?alt=media&token=af9c8c96-a4ba-4708-9466-e869fa87d835"
    },
    {
      name: "Hrida A Jain",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F126%20Hrida%20A%20Jain.jpg?alt=media&token=07d8fa9c-a66d-4dbe-b829-96c08ca5dc40"
    },
    {
      name: "Puneet Goyal",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F080%20Puneet%20Goyal.jpg?alt=media&token=077ab25a-316b-439f-afc3-edb550e9e621"
    },
    {
      name: "R Subramanian",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F034%20R%20Subramanian.jpg?alt=media&token=980d744c-8e95-4890-90db-54fddd0e704c"
    },
    {
      name: "GR Malhotra",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F012%20GR%20Malhotra.jpg?alt=media&token=e53049b6-3780-4b20-aad0-b77dc1305c3f"
    },
    {
      name: "Ashwin Ganesh",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F067%20Ashwin%20Ganesh.jpg?alt=media&token=3ac6da53-4633-41e4-923e-6c2f72a09e6d"
    },
    {
      name: "Raghav Kumar Saraf",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F059%20Raghav%20Saraf.jpg?alt=media&token=8d6597ef-bc21-460d-874c-11d245e1fc00"
    },
    {
      name: "Ezhilan P",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F019%20Ezhilan%20Prashanth.jpg?alt=media&token=c8102b6f-629b-483a-b9e7-c9d3b9011f1f"
    },
    {
      name: "Pavan Reddy V",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F113%20Pavan%20reddy.jpg?alt=media&token=cb370849-7e4a-45d6-9c4a-18aacb69336b"
    },
    {
      name: "Mehr Bhandari",
      photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FAsan%20Rockets%2F167%20Mehr%20Bhandari.jpg?alt=media&token=966fcfe6-5c66-467f-b47d-2d018cf64efd"
    }
  ],
"FVC United": [
  {
    name: "Suraiya Quazi",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F116%20Suraiya%20Quazi.jpg?alt=media&token=da761bff-b14b-479a-ad2c-28c30e8c5d5a"
  },
  {
    name: "Sachin Nichani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F114%20Sachin%20Nichani.jpg?alt=media&token=9af9166e-5090-482a-8fa6-af6cc48cbce8"
  },
  {
    name: "Sunny Ashok",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F045%20Sunny%20Ashok.jpg?alt=media&token=f174fb8d-36e9-45b5-88ce-eaad1e4a78d6"
  },
  {
    name: "Kunal K Suchdev",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F005%20Kunal%20Suchdev.jpg?alt=media&token=a2f7970c-5c12-41e2-818b-39f02cdcb3a7"
  },
  {
    name: "Chandrakanth Jain",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F091%20Chandrakanth%20jain.jpg?alt=media&token=1488c541-1e29-404c-b209-2ffaac91f46c"
  },
  {
    name: "Ram DilipKumar Darira",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F159%20Ram%20Darira.jpg?alt=media&token=101479c2-a213-407b-9f3e-e5332818f95b"
  },
  {
    name: "Tarun Agrawal",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F130%20Tarun%20Agrawal.jpg?alt=media&token=c026bcdd-9b9f-4895-927e-40f7d9ef3e24"
  },
  {
    name: "Rajkumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F157%20RAJKUMAR.jpg?alt=media&token=7ab9fd65-a3ef-4463-b041-cf5785fc3664"
  },
  {
    name: "Varun Mohta",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F014%20Varun%20Mohta.jpg?alt=media&token=67816ebc-fe0d-47a1-b32d-88666b1cfd4c"
  },
  {
    name: "Aditya Jain",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F096%20Aditya%20Jain.jpg?alt=media&token=a9381dd2-c7d9-4a9b-a263-6e7925e8a5de"
  },
  {
    name: "Shahid Asraf",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F154%20Shahid.jpg?alt=media&token=841041d3-7465-4ae1-a9f2-741de5af6440"
  },
  {
    name: "Shiv Kumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F161%20Shiv%20Kumar.jpg?alt=media&token=1192a25b-93dc-4bab-b726-4943377e6378"
  },
  {
    name: "Dr K. Sivaram Selvakumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F151%20Dr%20K%20Sivaram%20Selvakkumar.jpg?alt=media&token=25a30ca6-42fc-476d-8af4-8ca63de6f865"
  },
  {
    name: "Amritha Bhalla",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F017%20Amritha%20Bhalla.jpg?alt=media&token=bdee2439-f79d-4abd-962d-a4d1c2bb955c"
  },
  {
    name: "Viraj Sanjiv Shah",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F049%20Viraj%20Sanjiv%20Shah.jpg?alt=media&token=83bfb341-b8b6-47e9-b233-97023045c2c7"
  },
  {
    name: "Murtuza Shabbir Bhagat",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F031%20Murtuza%20Shabbir%20Bhagat.jpg?alt=media&token=b51c1882-3c73-4318-9cf6-3bcbe41cb06d"
  },
  {
    name: "Nilanshi Agrawal",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F035%20Nilanshi%20Agrawal.jpg?alt=media&token=ffd3b378-ddee-47f9-ab66-0b7c4a1450e8"
  },
  {
    name: "Prashant Mohta",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F122%20Prashant%20Mohta.jpg?alt=media&token=86ee3a2e-2237-4c1b-91b3-8216deab6f95"
  },
  {
    name: "Akshay Kumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F033%20Akshay%20Kumar.jpg?alt=media&token=e2a20367-a800-4fa2-802a-b228ebc5a4d6"
  },
  {
    name: "Dev Daniel",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F056%20Dev%20Daniel.jpg?alt=media&token=3683e52c-6ff7-4ab8-8d2e-fa751d478029"
  },
  {
    name: "Sham Kripalani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FFVC%20United%2F141%20Sham%20kriplani.jpg?alt=media&token=64c9e207-0231-43ae-a75f-243832c3da99"
  }
],
"Jhaver Smashers": [
  {
    name: "Kapil Jhaver",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F115%20Kapil%20Jhaver.jpg?alt=media&token=aa5995d1-4aa1-469f-bc63-870414e63984"
  },
  {
    name: "Deepak Narayanan B",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F041%20Deepak%20Narayanan%20B.jpg?alt=media&token=069c9931-8e61-4bbe-8e38-9a1f1751d217"
  },
  {
    name: "Devendar Bethala",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F060%20DEV%20BETHALA.jpg?alt=media&token=d7f13b50-ea2a-45e9-b5ec-656e4918c351"
  },
  {
    name: "M D Suresh Kumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F079%20M%20D%20Suresh%20Kumar.jpg?alt=media&token=7b0f79f3-1c92-418d-b35a-10624507eff3"
  },
  {
    name: "Pratham Rustagi",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F120%20Pratham%20Rustagi.jpg?alt=media&token=8978556c-67ba-4e70-8a92-f18c0337f7d0"
  },
  {
    name: "Anjale Sarah Stephanos",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F103%20Anjale%20Stephanos.jpg?alt=media&token=7606ce64-9393-4485-b110-407aac23201f"
  },
  {
    name: "Senthilkumar S K",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F101%20S%20K%20Senthilkumar.jpg?alt=media&token=c95057aa-764b-47f4-86d1-14cf03ee40dc"
  },
  {
    name: "Rhea Khanna",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F025%20Rhea%20Khanna.jpg?alt=media&token=9972c298-5d9b-4f98-a760-56db6ab8b98e"
  },
  {
    name: "Haresh Kishor",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F170%20Haresh%20Kishor.jpg?alt=media&token=02f65abc-954a-49c8-8813-49b16ebb9a1f"
  },
  {
    name: "George B Cherian",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F085%20George%20B%20Cherian.jpg?alt=media&token=4b0938fe-3878-44a1-bf75-91113715f1b7"
  },
  {
    name: "Thanaa A",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F006%20Thanaa%20A.jpg?alt=media&token=227d298b-aefb-4c0e-991c-be324351a86a"
  },
  {
    name: "R Surendranath",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F024%20R%20Surendranath.jpg?alt=media&token=b07ebc1a-ce79-4164-9709-ac750200f0eb"
  },
  {
    name: "Shanmugasundaram S",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F089%20SHANMUGASUNDARAM.jpg?alt=media&token=b2cbe52a-0e26-4f7c-9e59-56a106522109"
  },
  {
    name: "Varun Balachandran",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F108%20Varun%20Balachandran.jpg?alt=media&token=33049a49-5228-43cc-9982-c48f89cb32d2"
  },
  {
    name: "Sutanu Bhowmick",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F066%20SUTANU%20BHOWMICK.jpg?alt=media&token=3e8c16ee-96cb-4de1-b076-e0ff5b02f5d1"
  },
  {
    name: "Arvind Lodha B",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F020%20Arvind%20lodha.jpg?alt=media&token=44a63ab6-201a-480d-910e-ae7cfb3cbbd2"
  },
  {
    name: "Rajkumar Chitkara",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F099%20Raj%20Kumar%20Chitkara.jpg?alt=media&token=07a73574-4fd0-42a0-9d8a-1a8f96a6f4f1"
  },
  {
    name: "Praweesh Kumar Rajkumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F047%20Praweesh%20Kumar%20Rajkumar.jpg?alt=media&token=529e2deb-0743-4d91-929a-4acc37f04c00"
  },
  {
    name: "A Eshan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F119%20A%20Eshan.jpg?alt=media&token=23d69d29-fb11-4784-99da-8ff5c4c6d0bb"
  },
  {
    name: "Hiranand M",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F102%20Hiranand%20M.jpg?alt=media&token=1150c0df-4ac5-4d26-8d96-e0c7eff06b19"
  },
  {
    name: "Ketan C Bagadia",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FJhaver%20Smashers%2F168%20Ketan%20C%20Bagadia.jpg?alt=media&token=e872bd23-3089-4f66-8d1b-9a513b61a04e"
  }
],

"Kronos Super Kings": [
  {
    name: "Rajiv Sreekumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F164%20Rajiv%20Sreekumar.jpg?alt=media&token=28de1a01-9178-4388-9f6f-386d1d199820"
  },
  {
    name: "Prerak Shah",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F073%20Prerak%20Shah.jpg?alt=media&token=998abefa-d6d7-4f05-8e46-764adaf2e40b"
  },
  {
    name: "Raman Bajaj",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F145%20Raman%20bajaj.jpg?alt=media&token=3662109d-8cdb-4621-a8a4-5cc56ad02d32"
  },
  {
    name: "Sriram R",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F094%20Sriram%20Raju.jpg?alt=media&token=6e9567bb-492e-4e6c-94e7-2a7f5716288f"
  },
  {
    name: "Manish Kriplani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F052%20Manish.jpg?alt=media&token=2b835462-dc1e-46af-b18e-6d269c3ea880"
  },
  {
    name: "Ravi Rahul J",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F135%20Ravi%20Rahul%20J.jpg?alt=media&token=2a483701-0888-42c9-a2a1-1222373daf77"
  },
  {
    name: "Sahaanaa",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F112%20Sahaanaa.jpg?alt=media&token=07c7e4d0-30cb-46d2-8aea-6a5d6a9e679c"
  },
  {
    name: "Anmol K Shah",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F026%20Anmol%20Shah.jpg?alt=media&token=9741ed82-bc2f-4e58-baa3-5fbfde7fe0c5"
  },
  {
    name: "Sachin S",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F148%20Sachin%20%20S.jpg?alt=media&token=d7820338-48f2-49d6-a876-acb48eed3ac4"
  },
  {
    name: "Navaneet Bhaiya",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F015%20Navaneet%20Bhaiya.jpg?alt=media&token=dbb1a153-402f-42e1-83e3-ba8929eba21d"
  },
  {
    name: "Pearline Roopkumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F078%20Pearline%20Roopkumar.jpg?alt=media&token=89a061d5-8043-4105-bf92-4e4a7e99d27a"
  },
  {
    name: "C N Madanmohan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F127%20Madanmohan%20c%20n.jpg?alt=media&token=07001f28-554a-4c94-b0f9-26879e29d6d5"
  },
  {
    name: "John Eapen",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F002%20John%20Eapen.jpg?alt=media&token=1d2f91a4-13d8-4a3b-b083-368e1631eb51"
  },
  {
    name: "Aum Bhalla",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F100%20Aum%20Bhalla.jpg?alt=media&token=7ed08205-e4df-457d-8f34-34dc3f89128e"
  },
  {
    name: "Chetan Naik",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F038%20Chetan%20Naik.jpg?alt=media&token=687a92d0-9d57-4f4b-87d7-87824b7616ce"
  },
  {
    name: "Rahul Sreekumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F010%20Rahul%20Sreekumar.jpg?alt=media&token=42d39e93-22d3-4c89-a389-dddf9271a1ec"
  },
  {
    name: "Ishita Shete",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F069%20Ishita%20Shete.jpg?alt=media&token=d9615814-b03d-4bc2-91dc-77bf0786490b"
  },
  {
    name: "Meeth Shah",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F051%20Meeth%20Shah.jpg?alt=media&token=14058d4d-8a23-4bfa-8bda-739000f61dbf"
  },
  {
    name: "V T Rajinikanth",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F046%20V%20T%20Rajinikanth.jpg?alt=media&token=24021fe6-2dec-4b0a-8ff4-237acc79f5b5"
  },
  {
    name: "Ritanyaasri S K",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F165%20Ritanyaasri%20S%20K.jpg?alt=media&token=79d95e0c-c24a-4622-8e93-3abd05b65862"
  },
  {
    name: "Irudayarajan S",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FKronos%20Super%20King%2F155%20Irudayarajan.jpg?alt=media&token=13c369b0-7e42-4ff3-b98e-119cd5d077ad"
  }
],

"Lanson Knights": [
  {
    name: "Lankalingam M",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F173%20Lankalingam%20M.jpg?alt=media&token=e4426fa2-1b21-4d1f-b33d-d8d2d9ec2d8e"
  },
  {
    name: "Arunadithya SS",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F058%20Arunadithya%20SS.jpg?alt=media&token=98bcd856-d38f-4dca-99b0-00dcbd331204"
  },
  {
    name: "Manu Vergis",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F163%20Manu%20Vergis.jpg?alt=media&token=b6509b33-e79d-4b59-8461-4ccc636a0dd1"
  },
  {
    name: "Sameer Shroff",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F162%20Sameer%20Shroff.jpg?alt=media&token=39cd0f33-a222-4513-bb1c-03c7a15685cc"
  },
  {
    name: "Sanjey S Ahuja",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F139%20Sanjey%20S%20Ahuja.jpg?alt=media&token=fd4539ac-91d4-4fad-8892-35ef39ddd960"
  },
  {
    name: "Sanjana Sriram",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F121%20Sanjana%20Sriram.jpg?alt=media&token=ff826cc6-7393-455b-81f7-93acfaf8151e"
  },
  {
    name: "K Sundarajan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F039%20K%20Sundarrajan.jpg?alt=media&token=f6321a37-e0a6-4002-9ee7-b3c92e813e26"
  },
  {
    name: "Kunal Khicha",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F124%20Kunal%20khicha.jpg?alt=media&token=87047f69-e624-41da-bd6f-5efcb1c856a2"
  },
  {
    name: "Niyathi Nishanth",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F166%20Niyathi%20Nishanth.jpeg?alt=media&token=ad3a738b-5db8-4727-b360-25cb05c9722e"
  },
  {
    name: "Anirudh H Duseja",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F142%20Anirudh%20Duseja.jpg?alt=media&token=b67b5f52-498e-43b7-8034-bd0b8bc89670"
  },
  {
    name: "Rahul Saraf",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F136%20Rahul%20saraf.jpg?alt=media&token=819bbefa-a471-4a44-8456-249dfa6ed007"
  },
  {
    name: "Gulshan Khatri",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F087%20Gulshan%20Khatri.jpg?alt=media&token=57ba3860-ee95-47ed-8d20-2cb9c7b9724a"
  },
  {
    name: "Karan Daswani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F036%20Karan%20Daswani.jpg?alt=media&token=0b1a7cb2-e29f-40e4-955e-d4d02d3b08df"
  },
  {
    name: "Sriram Nagaswamy",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F125%20Sriram%20Nagaswamy.jpg?alt=media&token=76a146c3-151f-418d-b0e8-7a660d052fa0"
  },
  {
    name: "Harshil Jain",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F097%20Harshil%20Jain.jpg?alt=media&token=334a7ea6-7a58-47e0-97a1-30d9da902f63"
  },
  {
    name: "R Ramanathan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F028%20R%20Ramanathan.jpg?alt=media&token=84ac9072-a8fc-40ba-ab78-d376ad539dde"
  },
  {
    name: "Pranav Krishnakumar Lilani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F171%20Pranav%20Krishnakumar%20Lilani.jpg?alt=media&token=94628c15-c85e-4ff0-93d6-b65e1a399b51"
  },
  {
    name: "Gautham Ram Natraj",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F048%20N%20Gautham%20Ram.jpg?alt=media&token=ffd31e43-0a59-456c-8966-7c4ecb07bbba"
  },
  {
    name: "Yuvan Ram Darira",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F153%20Yuvan%20darira.jpg?alt=media&token=fcfaf2d9-d00d-4999-b9d6-f0a718e8618c"
  },
  {
    name: "Nourin Tanseer",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F105%20Nourin%20Tanseer.jpg?alt=media&token=05433b6c-2bb5-46e6-9b44-7aeb53e4cf6d"
  },
  {
    name: "Ravi Jaiswal",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FLanson%20Knights%2F160%20Ravi%20jaiswal.jpg?alt=media&token=cb0be641-9af2-4556-96d1-1a2cfac2d99c"
  }
],
 "SL Mavericks": [
  {
    name: "Palani Vel N V S",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F150%20Palani%20Vel%20NVS.jpg?alt=media&token=21c68ca4-21a8-4aa0-a8fa-4c834fbe4bc6"
  },
  {
    name: "Sanskar Surana",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F143%20Sanskar%20Surana.jpg?alt=media&token=b70f2791-4cb9-4a17-af8a-16073368d744"
  },
  {
    name: "Vivek Nichani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F021%20Vivek%20Nichani.jpg?alt=media&token=a6532f02-8409-4c85-ae50-95951fe92d01"
  },
  {
    name: "Punit Sampat",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F140%20Punit%20Sampat.jpg?alt=media&token=2cf905d6-c524-4e1a-9883-b1e5a6cdb83e"
  },
  {
    name: "Sumit Kumar Kalra",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F138%20Sumit%20Kalra.jpeg?alt=media&token=c4f8b63b-5098-483e-9f07-65dd8e21a445"
  },
  {
    name: "T Sai Prakash",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F043%20T%20Sai%20Prakash.jpg?alt=media&token=126ab09e-2163-4f45-8a4d-c7a9bbb9ce60"
  },
  {
    name: "Rajendran S P",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F053%20Rajendran.jpg?alt=media&token=61456475-5017-4c4b-8558-60c2ee8a9cfb"
  },
  {
    name: "Dhanasekar S",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F092%20Dhanasekar.jpg?alt=media&token=4c4ee78a-00a1-4a2e-b56d-7a2ae65ae7ad"
  },
  {
    name: "Bhavna Anil",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F011%20Bhavna%20Anil.jpg?alt=media&token=1569461a-6a33-4a30-a0ad-1122a88292c7"
  },
  {
    name: "Mukesh Kumar Saraf",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F004%20Mukesh%20Kumar%20Saraf.jpg?alt=media&token=5900b1d9-43e0-4431-a000-96205f268ec0"
  },
  {
    name: "Rohan Ahuja",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F082%20Rohan%20Ahuja.jpg?alt=media&token=59fbe22e-7760-4958-a922-c46d4e4fa17a"
  },
  {
    name: "Dr Vivek Mady",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F093%20Dr%20Vivek%20Mady.jpg?alt=media&token=f9a50499-dd31-41d4-8885-dc34a4b41523"
  },
  {
    name: "Anmol Rao",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F147%20Anmol%20Rao.jpg?alt=media&token=0e0ef915-d70e-40fd-9122-c0a40dfa4634"
  },
  {
    name: "Aditya Bhasin",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F133%20Aditya%20Bhasin.jpg?alt=media&token=439a85fb-556e-4fd6-8d3e-f1c4f530fd0d"
  },
  {
    name: "Smita Bhaiya",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F065%20Smita%20Bhaiya.jpg?alt=media&token=af618b6a-a27a-4b11-9d30-c5e61b4ee3ad"
  },
  {
    name: "Ram Prakash R",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F050%20Ramprakash.jpg?alt=media&token=41465fe8-95bb-46d2-ab45-6bc59d94e326"
  },
  {
    name: "Rohit Ravindra",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F040%20Rohit%20Ravindra.jpg?alt=media&token=74e5143a-7938-441a-b11a-a9ffd7620a08"
  },
  {
    name: "Manav Jain",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F107%20Mamav%20jain.jpg?alt=media&token=24058110-4394-4035-9469-6c006858b1fd"
  },
  {
    name: "Vijaya Ravi Subramaniam",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F001%20Vijaya%20ravi%20subramaniam.jpg?alt=media&token=2db496dd-bb6f-49fd-85c8-d2ef18cc1ff0"
  },
  {
    name: "Vivek Bhandari",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F023%20Vivek%20Bhandari.jpg?alt=media&token=b8478246-d365-4518-ada0-9719e62c7a24"
  },
  {
    name: "Samveer Singh",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSL%20Mavericks%2F062%20SAMVEER%20SINGH.jpg?alt=media&token=5a3d18cd-a3c6-4279-9b89-118467666604"
  }
],
"SR Dream Chasers": [
  {
    name: "Nahum Rajkumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F008%20Nahum%20Rajkumar.jpg?alt=media&token=cb6fba6e-922e-4669-96da-2559119e43df"
  },
  {
    name: "Ankur Malhotra",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F018%20Ankur%20Malhotra.jpg?alt=media&token=539a5c3a-5870-46ff-b17f-a5c338435f5b"
  },
  {
    name: "Naresh M Nichani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F022%20Naresh%20M%20Nichani.jpg?alt=media&token=1b6b43cf-0bff-4773-bd24-dbfd1f772257"
  },
  {
    name: "Abhay Kumar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F027%20Abhay%20Kumar.jpg?alt=media&token=1903ec5f-f868-4a43-b46a-b7ed86aa97d0"
  },
  {
    name: "Saji Alexander Philip",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F030%20Saji%20Alexander%20Philip.jpg?alt=media&token=94eb726b-c046-4667-8378-a7dc327993f9"
  },
  {
    name: "T S Bhaaskar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F055%20T%20S%20Bhaaskar.jpg?alt=media&token=11f8b9c8-918d-4f7d-9dc9-df859c9a757f"
  },
  {
    name: "Sanjay Udupi",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F057%20Sanjay%20Udupi.jpg?alt=media&token=42efcda2-6b96-47a9-a06e-628a4bf7dcb4"
  },
  {
    name: "Vijayaraghavendra T",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F064%20Vijayaraghavendra%20T.jpg?alt=media&token=516289d5-ce4e-4d7f-9622-ad4848351a20"
  },
  {
    name: "Tejus Sawjiani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F071%20Tejus%20Sawjiani.jpg?alt=media&token=cf2e641f-54cc-4db3-abda-d3d431e1bc67"
  },
  {
    name: "Nishank Sakariya",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F076%20Nishank%20Sakariya.jpg?alt=media&token=4875ed33-0535-4bfe-a5c9-a04f65fd0c50"
  },
  {
    name: "Dhruv",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F095%20Dhruv.jpg?alt=media&token=cb5ec09a-b798-47f7-9676-0adff1697d36"
  },
  {
    name: "Rehaan Theodore",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F106%20Rehaan%20Theodore.jpg?alt=media&token=0a5ede5d-dcd1-44c1-ab40-ddfcfa63c488"
  },
  {
    name: "Shiven Sayani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F109%20Shiven%20Sayani.jpg?alt=media&token=b1f53918-9e81-4095-8533-5b8c617c5f40"
  },
  {
    name: "C K Jaya Lakshmi",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F111%20C%20K%20Jaya%20Lakshmi.jpg?alt=media&token=ab22e8b5-4aa8-4aca-92a0-2c871d7be914"
  },
  {
    name: "Shweta Bhandari",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F123%20Shweta%20Bhandari.jpg?alt=media&token=2b8ab353-5cf0-410d-bf81-c378c8c8bd31"
  },
  {
    name: "Pooja Khanna",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F144%20Pooja%20Khanna.jpg?alt=media&token=13ffa346-3928-4f88-b351-1ea707a12dde"
  },
  {
    name: "Kunal Daswani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F146%20Kunal%20Daswani.jpg?alt=media&token=57035407-8e85-4d80-bdd7-18ed988c5f54"
  },
  {
    name: "Sahaj Surana",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F152%20Sahaj%20Surana.jpg?alt=media&token=63086d3f-f78d-4cf3-bdcf-b353cf6e8e77"
  },
  {
    name: "Tejas Prithvi",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F156%20Tejas%20Prithvi.jpg?alt=media&token=0620f0a3-7a9b-4570-a1b6-f25715a8b6e1"
  },
  {
    name: "Rajesh Chimandas",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F174%20Rajesh%20Chimandas.jpeg?alt=media&token=feacdca6-a38a-47f4-a76d-31d7798dde2c"
  },
  {
    name: "Shiv Kumar Poddar",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSR%20Dream%20Chasers%2F175%20Shiv%20Kumar%20Poddar.jpeg?alt=media&token=e535a3e5-0db7-46a0-bd73-eac449101029"
  }
],
  "Sreerosh Force": [
  {
    name: "Hisham Hassan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F009%20Hisham%20Hassan.jpg?alt=media&token=c8c3cc6e-663d-4fcb-b417-817edee0ae87"
  },
  {
    name: "Siddharth S",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F013%20Siddharth%20S.jpg?alt=media&token=b44d93de-ae91-4b44-bd23-8de7f11efb75"
  },
  {
    name: "Ashrith Ram Logan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F016%20Ashrith%20Ram%20Logan.jpg?alt=media&token=be351062-35bb-4abc-86d6-b33b23c96288"
  },
  {
    name: "Daivik Sriram",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F032%20Daivik%20Sriram.jpg?alt=media&token=ba72accb-dc99-4f00-b70e-7ef424ce3d01"
  },
  {
    name: "Tanseer Ahmed",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F037%20Tanseer%20Ahmed.jpg?alt=media&token=02d8cbd9-d982-4fb4-9cf0-804c90011d9a"
  },
  {
    name: "Gaurav Jain",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F042%20Gaurav%20Jain.jpg?alt=media&token=ab6c6db3-4a12-46c8-a566-8d5a90d16f3a"
  },
  {
    name: "Satveer V Dhalani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F063%20Satveer%20V%20Dhalani.jpg?alt=media&token=4687e440-f44c-44b1-9289-c41d82024a91"
  },
  {
    name: "Srilaxmi Pampana",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F068%20Srilaxmi%20Pampana.jpg?alt=media&token=982415eb-80bc-488e-ada5-1f391c8a9035"
  },
  {
    name: "Pranay Bihani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F070%20Pranay%20Bihani.jpg?alt=media&token=4fcc0707-2138-4599-a14c-e315b750c240"
  },
  {
    name: "Sreedharan Payani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F072%20Sreedharan%20payani.jpg?alt=media&token=576dc22c-893d-4755-bba0-3760a464a871"
  },
  {
    name: "Hiren Sreedharan",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F074%20Hiren%20Sreedharan.jpg?alt=media&token=00d71ba7-d474-43cb-bb53-a937ecbcf116"
  },
  {
    name: "Ghanshyam Hemdev",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F075%20Ghanshyam%20hemdev.jpg?alt=media&token=09784ea3-df5f-40dd-a6cc-327ce7f5d7b0"
  },
  {
    name: "Krisha Vijay",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F086%20Krisha%20Vijay.jpg?alt=media&token=f9949478-ff90-4baf-a2c8-d347f2010454"
  },
  {
    name: "George Mathew",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F090%20George%20Mathew.jpg?alt=media&token=0558d23c-170a-4783-902c-677dbbd1fbce"
  },
  {
    name: "Suraj Sayani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F098%20Suraj%20Sayani.jpg?alt=media&token=ff333acc-8476-4b76-b667-d98a14d2933c"
  },
  {
    name: "Rohit Ahuja",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F104%20Rohit%20ahuja.jpg?alt=media&token=81e61ce1-4cc6-4a86-b1ca-a494c28702dd"
  },
  {
    name: "Shaunak Sankla",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F118%20Shaunak%20Sankla.jpg?alt=media&token=436e53a0-ea06-4fb8-b917-bec04019007b"
  },
  {
    name: "Gautam K Dayaldasani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F129%20Gautam%20K%20Dayaldasani.jpg?alt=media&token=c84b2ccf-52da-414d-bfba-c8e855927b7c"
  },
  {
    name: "Vineesh",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F132%20Vineesh.jpg?alt=media&token=617fd9f1-56e7-48f2-b474-44af7cd1dc70"
  },
  {
    name: "Amit Jain",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F137%20AMIT%20JAIN.jpg?alt=media&token=c47b33fe-17e7-4164-ae8b-29a5917ed049"
  },
  {
    name: "Krittika Pranav Lilani",
    photo: "https://firebasestorage.googleapis.com/v0/b/presidency-olympiad.firebasestorage.app/o/players%2Fphotos%2FSreerosh%20Force%2F172%20Krittika%20Pranav%20Lilani.jpg?alt=media&token=256dfd38-2575-4e45-ab3c-e2e20c62aebf"
  }
]
}

export interface SeedProgress {
  step: string;
  done: number;
  total: number;
}

const now = () => new Date().toISOString();

async function seedTeamsAndPlayers(tournamentId: string, onProgress?: (p: SeedProgress) => void) {
  const total = TEAMS.length;
  for (let ti = 0; ti < total; ti++) {
    const teamData = TEAMS[ti];
    onProgress?.({ step: `Creating team: ${teamData.name}`, done: ti, total });

    const teamRef = await addDoc(collection(db, 'teams'), {
      tournamentId,
      name: teamData.name,
      logo: teamData.logo,
      jerseyColor: teamData.jerseyColor,
      coachName: '',
      captainName: teamData.captainName,
      owners: teamData.owners,
      sports: SPORTS,
      players: [],
      createdAt: now(),
      updatedAt: now(),
    });
    const teamId = teamRef.id;

    const playerNames = PLAYERS_BY_TEAM[teamData.name] ?? [];
    for (let i = 0; i < playerNames.length; i++) {
      await addDoc(collection(db, 'players'), {
        name: playerNames[i].name,
        photo: playerNames[i].photo,
        teamId,
        teamName: teamData.name,
        teamLogo: teamData.logo,
        tournamentId,
        sport: '',
        role: 'Player',
        jerseyNumber: String(i + 1),
        stats: {},
        createdAt: now(),
        updatedAt: now(),
      });
    }
  }
}

export async function cleanDuplicates(onProgress?: (msg: string) => void): Promise<string> {
  onProgress?.('Fetching all PC Olympiad tournaments...');
  const snap = await getDocs(query(collection(db, 'tournaments'), where('name', '==', PC_TOURNAMENT_NAME)));

  if (snap.size <= 1) {
    return snap.size === 0
      ? 'No PC Olympiad tournament found.'
      : 'No duplicates found — database is clean.';
  }

  const sorted = snap.docs.sort((a, b) => {
    const ta = a.data().createdAt ?? '';
    const tb = b.data().createdAt ?? '';
    return tb.localeCompare(ta);
  });

  const keepId = sorted[0].id;
  const deleteIds = sorted.slice(1).map(d => d.id);

  let deletedTournaments = 0;
  let deletedTeams = 0;
  let deletedPlayers = 0;

  for (const tId of deleteIds) {
    onProgress?.(`Removing duplicate tournament ${tId}...`);

    const teamsSnap = await getDocs(query(collection(db, 'teams'), where('tournamentId', '==', tId)));
    for (const t of teamsSnap.docs) {
      const playersSnap = await getDocs(query(collection(db, 'players'), where('teamId', '==', t.id)));
      for (const p of playersSnap.docs) {
        await deleteDoc(doc(db, 'players', p.id));
        deletedPlayers++;
      }
      await deleteDoc(doc(db, 'teams', t.id));
      deletedTeams++;
    }

    const orphanedPlayers = await getDocs(query(collection(db, 'players'), where('tournamentId', '==', tId)));
    for (const p of orphanedPlayers.docs) {
      await deleteDoc(doc(db, 'players', p.id));
      deletedPlayers++;
    }

    await deleteDoc(doc(db, 'tournaments', tId));
    deletedTournaments++;
  }

  onProgress?.('Done!');
  return `Cleaned ${deletedTournaments} duplicate tournament(s), ${deletedTeams} teams, ${deletedPlayers} players. Kept tournament ID: ${keepId}`;
}

export async function seedPCOlympiad(
  createdBy: string,
  onProgress?: (p: SeedProgress) => void,
): Promise<{ tournamentId: string; message: string }> {
  const totalSteps = TEAMS.length;

  onProgress?.({ step: 'Checking existing data...', done: 0, total: totalSteps });

  const existing = await getDocs(query(collection(db, 'tournaments'), where('name', '==', PC_TOURNAMENT_NAME)));

  let tournamentId: string;

  if (!existing.empty) {
    const sorted = existing.docs.sort((a, b) =>
      (b.data().createdAt ?? '').localeCompare(a.data().createdAt ?? '')
    );
    tournamentId = sorted[0].id;

    const existingTeams = await getDocs(query(collection(db, 'teams'), where('tournamentId', '==', tournamentId)));
    if (!existingTeams.empty) {
      onProgress?.({ step: 'Already seeded!', done: totalSteps, total: totalSteps });
      return {
        tournamentId,
        message: `PC Olympiad already seeded (${existingTeams.size} teams found). Use Clean Duplicates if you see extra data.`,
      };
    }

    await seedTeamsAndPlayers(tournamentId, onProgress);
    const totalPlayers = Object.values(PLAYERS_BY_TEAM).flat().length;
    onProgress?.({ step: 'Done!', done: totalSteps, total: totalSteps });
    return { tournamentId, message: `Added ${TEAMS.length} teams and ${totalPlayers} players to existing PC Olympiad.` };
  }

  onProgress?.({ step: 'Creating tournament...', done: 0, total: totalSteps });
  const tournRef = await addDoc(collection(db, 'tournaments'), {
    name: PC_TOURNAMENT_NAME,
    logo: 'https://firebasestorage.googleapis.com/v0/b/registration-portal-cb38d.firebasestorage.app/o/PC%20Olympiad%2FKSK.png?alt=media&token=48c7507e-eaef-4abd-acef-5e5407369eb8',
    banner: '',
    startDate: '2025-06-01',
    endDate: '2025-06-30',
    location: 'Presidency Club, Chennai',
    organizer: 'Presidency Club',
    sports: SPORTS,
    sponsors: [],
    liveStreamUrl: '',
    status: 'active',
    createdBy,
    createdAt: now(),
    updatedAt: now(),
  });
  tournamentId = tournRef.id;

  await seedTeamsAndPlayers(tournamentId, onProgress);

  const totalPlayers = Object.values(PLAYERS_BY_TEAM).flat().length;
  onProgress?.({ step: 'Done!', done: totalSteps, total: totalSteps });
  return { tournamentId, message: `PC Olympiad seeded with ${TEAMS.length} teams and ${totalPlayers} players!` };
}
