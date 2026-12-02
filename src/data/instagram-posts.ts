import type { ImageMetadata } from 'astro';
import type { SupportedLocale } from '../i18n/utils';
import campNou from '../assets/instagram/camp-nou.jpg';
import rome from '../assets/instagram/rome.jpg';
import barca from '../assets/instagram/barca.jpg';
import porto from '../assets/instagram/porto.jpg';
import paris from '../assets/instagram/paris.jpg';
import iparana from '../assets/instagram/iparana.jpg';

type InstagramPost = {
  url: string;
  date: string;
  image: ImageMetadata;
  title: Record<SupportedLocale, string>;
  alt: Record<SupportedLocale, string>;
};

export const INSTAGRAM_POSTS: readonly InstagramPost[] = [
  {
    url: 'https://www.instagram.com/p/Df0UpfkGu-Y/',
    date: '2026-11-16',
    image: campNou,
    title: {
      pt: 'Um dia para lembrar no Camp Nou',
      en: 'A day to remember at Camp Nou',
    },
    alt: {
      pt: 'Fachada da Barça Store com o escudo do clube',
      en: 'Barça Store entrance with the club crest',
    },
  },
  {
    url: 'https://www.instagram.com/p/Dd1_OqkGrXR/',
    date: '2026-09-28',
    image: rome,
    title: { pt: 'Dias em Roma', en: 'Days in Rome' },
    alt: {
      pt: 'Naélio em frente às colunas do Panteão',
      en: "Naélio in front of the Pantheon's columns",
    },
  },
  {
    url: 'https://www.instagram.com/reel/DcW9ZfITh5b/',
    date: '2026-08-22',
    image: barca,
    title: {
      pt: 'Vivendo o Barça de perto',
      en: 'Seeing Barça up close',
    },
    alt: {
      pt: 'Letreiro dourado «Més que un club» em uma parede azul',
      en: 'Gold “Més que un club” lettering on a blue wall',
    },
  },
  {
    url: 'https://www.instagram.com/p/DcEOnE6O9pv/',
    date: '2026-08-15',
    image: porto,
    title: { pt: 'Porto, Portugal', en: 'Porto, Portugal' },
    alt: {
      pt: 'Naélio em um mirante com o rio Douro ao fundo',
      en: 'Naélio at a viewpoint above the Douro River',
    },
  },
  {
    url: 'https://www.instagram.com/reel/DbZGj2Nt48D/',
    date: '2026-07-29',
    image: paris,
    title: { pt: 'Um café em Paris', en: 'Coffee in Paris' },
    alt: {
      pt: 'Uma mão segurando um passaporte brasileiro',
      en: 'A hand holding a Brazilian passport',
    },
  },
  {
    url: 'https://www.instagram.com/p/DZ2ieqKulyj/',
    date: '2026-06-21',
    image: iparana,
    title: {
      pt: 'Um registro em Iparana',
      en: 'A moment in Iparana',
    },
    alt: {
      pt: 'Naélio de gravata tirando uma foto em um jardim',
      en: 'Naélio wearing a tie and taking a photo in a garden',
    },
  },
];
