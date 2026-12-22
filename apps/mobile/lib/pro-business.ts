import { createContext, useContext } from 'react';

/** Negócio do modo profissional: trocar de aba não repete o parâmetro da rota. */
export const ProBusinessContext = createContext('');

export const useProBusiness = () => useContext(ProBusinessContext);
