import type { ImageMetadata } from 'astro';
import type { SupportedLocale } from '../i18n/utils';
import campNou from '../assets/instagram/camp-nou.jpg';
import rome from '../assets/instagram/rome.jpg';
import porto from '../assets/instagram/porto.jpg';
import deepCove from '../assets/instagram/deep-cove.jpg';
import cnTower from '../assets/instagram/cn-tower.jpg';
import miami from '../assets/instagram/miami.jpg';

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
    url: 'https://www.instagram.com/p/DK8iD8VxLFa/?img_index=1',
    date: '2025-06-15',
    image: deepCove,
    title: { pt: 'Deep Cove', en: 'Deep Cove' },
    alt: {
      pt: 'Naélio em um mirante acima da baía de Deep Cove',
      en: 'Naélio at a lookout above Deep Cove',
    },
  },
  {
    url: 'https://www.instagram.com/p/DCCmV6Sy6Br/?img_index=1',
    date: '2024-11-06',
    image: cnTower,
    title: { pt: 'CN Tower, Toronto', en: 'CN Tower, Toronto' },
    alt: {
      pt: 'A CN Tower entre prédios de Toronto, emoldurada por folhas',
      en: 'The CN Tower between Toronto buildings, framed by leaves',
    },
  },
  {
    url: 'https://www.instagram.com/p/DBEa_QevQo1/?img_index=1',
    date: '2024-10-13',
    image: miami,
    title: { pt: 'Miami, Flórida', en: 'Miami, Florida' },
    alt: {
      pt: 'Posto de salva-vidas laranja na areia, com o mar ao fundo',
      en: 'An orange lifeguard tower on the sand with the ocean behind it',
    },
  },
];
