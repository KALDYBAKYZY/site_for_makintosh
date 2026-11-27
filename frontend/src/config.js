export const API_URL = import.meta.env.VITE_API_URL || '';
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD || 'z1rcsajd';

export const COMPANY = 'ИП Кумисбек';
export const LEGAL = { name: 'ИП Күмісбек', bin: '070511500073', address: 'Микрорайон Аккент, 41' };
export const LOW_STOCK = 15;

export const CONTACTS = [
  { name: 'Бақдаулет', phone: '+7 705 557 88 08', wa: '77055578808' },
  { name: 'Мырзахан', phone: '+7 705 884 43 60', wa: '77058844360' }
];

export const FALLBACK_CATEGORIES = [
  { code: 'DL', name: 'Куклы и сюжетные наборы', nameKz: 'Қуыршақтар және сюжетті жиынтықтар', color: '#FBE3E8', order: 1 },
  { code: 'CR', name: 'Машинки и транспорт', nameKz: 'Көліктер мен техника', color: '#DFF3F8', order: 2 },
  { code: 'RB', name: 'Роботы, бластеры и наборы', nameKz: 'Роботтар, бластерлер және жиынтықтар', color: '#E4DDF5', order: 3 },
  { code: 'SQ', name: 'Сквиши, слаймы и песок', nameKz: 'Сквиштер, слаймдар және құм', color: '#E3F5E1', order: 4 },
  { code: 'RZ', name: 'Развивающие игрушки', nameKz: 'Дамытушы ойыншықтар', color: '#FDEBD3', order: 5 },
  { code: 'KN', name: 'Конструкторы', nameKz: 'Конструкторлар', color: '#FFF3C9', order: 6 },
  { code: 'NG', name: 'Настольные игры', nameKz: 'Үстел ойындары', color: '#E1E8FA', order: 7 },
  { code: 'BB', name: 'Игрушки для малышей', nameKz: 'Сәбилерге арналған ойыншықтар', color: '#DDF2EC', order: 8 },
  { code: 'PL', name: 'Мягкие игрушки и фигурки', nameKz: 'Жұмсақ ойыншықтар мен фигуралар', color: '#F9E1F0', order: 9 },
  { code: 'BL', name: 'Мячи, ледянки и брелоки', nameKz: 'Доптар, шаналар және брелоктар', color: '#F1ECE4', order: 10 }
];


export const UNITS = ['шт.', 'набор', 'упак.'];

export const STATUSES = ['new', 'assembled', 'delivered', 'cancelled'];