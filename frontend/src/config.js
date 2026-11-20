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

export const CATEGORIES = [
  { code: 'DL', ru: 'Куклы и сюжетные наборы', kz: 'Қуыршақтар және сюжетті жиынтықтар', shortRu: 'Куклы', shortKz: 'Қуыршақтар', bg: '#FBE3E8' },
  { code: 'CR', ru: 'Машинки и транспорт', kz: 'Көліктер мен техника', shortRu: 'Машинки', shortKz: 'Көліктер', bg: '#DFF3F8' },
  { code: 'RB', ru: 'Роботы, бластеры и наборы', kz: 'Роботтар, бластерлер және жиынтықтар', shortRu: 'Роботы', shortKz: 'Роботтар', bg: '#E4DDF5' },
  { code: 'SQ', ru: 'Сквиши, слаймы и песок', kz: 'Сквиштер, слаймдар және құм', shortRu: 'Сквиши', shortKz: 'Сквиштер', bg: '#E3F5E1' },
  { code: 'RZ', ru: 'Развивающие игрушки', kz: 'Дамытушы ойыншықтар', shortRu: 'Развивающие', shortKz: 'Дамытушы', bg: '#FDEBD3' },
  { code: 'KN', ru: 'Конструкторы', kz: 'Конструкторлар', shortRu: 'Конструкторы', shortKz: 'Конструкторлар', bg: '#FFF3C9' },
  { code: 'NG', ru: 'Настольные игры', kz: 'Үстел ойындары', shortRu: 'Настольные', shortKz: 'Үстел ойындары', bg: '#E1E8FA' },
  { code: 'BB', ru: 'Игрушки для малышей', kz: 'Сәбилерге арналған ойыншықтар', shortRu: 'Малыши', shortKz: 'Сәбилерге', bg: '#DDF2EC' },
  { code: 'PL', ru: 'Мягкие игрушки и фигурки', kz: 'Жұмсақ ойыншықтар мен фигуралар', shortRu: 'Мягкие', shortKz: 'Жұмсақ', bg: '#F9E1F0' },
  { code: 'BL', ru: 'Мячи, ледянки и брелоки', kz: 'Доптар, шаналар және брелоктар', shortRu: 'Мячи', shortKz: 'Доптар', bg: '#F1ECE4' }
];

export const CATEGORY_BY_CODE = Object.fromEntries(CATEGORIES.map((c) => [c.code, c]));

export const UNITS = ['шт.', 'набор', 'упак.'];

export const STATUSES = ['new', 'assembled', 'delivered', 'cancelled'];