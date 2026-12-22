/** Fotos ilustrativas; origem e licença em `assets/photos/README.md`. */
import barber from '../assets/photos/barber-scissors.jpg';
import barberCut from '../assets/photos/barber-cut.jpg';
import cake from '../assets/photos/cake.jpg';
import cupcakes from '../assets/photos/cupcakes.jpg';
import electrician from '../assets/photos/electrician.jpg';
import plumber from '../assets/photos/plumber.jpg';
import seamstress from '../assets/photos/seamstress.jpg';

export const categoryPhotos = {
  beleza: { src: barber, alt: 'Barbeiro aparando a barba de um cliente' },
  reparos: { src: plumber, alt: 'Encanador ajustando o sifão de uma pia' },
  comida: { src: cupcakes, alt: 'Cupcakes com cobertura colorida' },
  atelies: { src: seamstress, alt: 'Costureira ao telefone em seu ateliê' },
} as const;

export const servicePhotos = {
  agendar: { src: barberCut, alt: 'Barbeiro cortando o cabelo de um cliente' },
  orcamento: { src: electrician, alt: 'Eletricista instalando fiação' },
  produtos: { src: cake, alt: 'Bolo confeitado sobre um suporte branco' },
} as const;
