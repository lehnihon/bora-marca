/**
 * Conteúdo institucional da homepage. Descreve somente regras do PRD; não contém métricas,
 * depoimentos, avaliações, parceiros, selos ou disponibilidade inventados (FR-SITE-004).
 */

export const hero = {
  title: 'Seu bairro tem talento. Bora marcar?',
  lead: 'Descubra serviços e produtos locais, escolha como contratar e combine os detalhes diretamente com quem faz.',
  city: 'Socorro-SP',
} as const;

export interface HiringMode {
  readonly id: string;
  readonly title: string;
  readonly action: string;
  readonly examples: string;
  readonly summary: string;
}

export const hiringModes: readonly HiringMode[] = [
  {
    id: 'agendar',
    title: 'Serviços com horário',
    action: 'Agendar',
    examples: 'Salões, barbearias, estética e agendamento de clínicas',
    summary:
      'Veja serviços, duração, preço de referência e horários livres de cada profissional, e reserve sem precisar ligar.',
  },
  {
    id: 'orcamento',
    title: 'Serviços sob orçamento',
    action: 'Pedir orçamento',
    examples: 'Eletricistas, encanadores, construção, fretes e motoristas',
    summary:
      'Descreva o que precisa para um profissional ou para todos os que atendem a categoria no seu bairro, compare os orçamentos e escolha um.',
  },
  {
    id: 'produtos',
    title: 'Produtos e encomendas',
    action: 'Fazer pedido',
    examples: 'Bolos, doces, refeições e produtores locais',
    summary:
      'Monte um carrinho com itens de um mesmo fornecedor e envie o resumo pelo WhatsApp para combinar retirada ou entrega.',
  },
];

export interface Flow {
  readonly id: string;
  readonly title: string;
  readonly steps: readonly string[];
  readonly note: string;
}

export const flows: readonly Flow[] = [
  {
    id: 'fluxo-agendar',
    title: 'Agendar um horário',
    steps: [
      'Escolha o serviço e o profissional e veja os horários livres.',
      'Revise duração, preço de referência e condições de cancelamento antes de confirmar.',
      'O agendamento é confirmado na hora e você recebe lembretes antes do horário.',
    ],
    note: 'Precisa de outro horário? Cancele pelo app e escolha outro: o horário anterior é liberado na hora.',
  },
  {
    id: 'fluxo-orcamento',
    title: 'Pedir um orçamento',
    steps: [
      'Descreva a necessidade, o bairro, a urgência e, se quiser, anexe fotos ou áudio.',
      'Peça a um profissional específico ou abra o pedido para a categoria: ele fica aberto por 48 horas.',
      'Compare valores, prazos e condições e escolha um orçamento.',
    ],
    note: 'Endereço completo, fotos, áudio e contato só são liberados para o profissional que você escolher.',
  },
  {
    id: 'fluxo-produtos',
    title: 'Pedir produtos',
    steps: [
      'Adicione itens de um mesmo fornecedor ao carrinho, com quantidades e observações.',
      'Confira a prévia e envie o pedido pelo WhatsApp do fornecedor.',
      'Combine retirada, entrega e pagamento diretamente com quem vende.',
    ],
    note: 'Abrir o WhatsApp não confirma o pedido: a confirmação é sempre do fornecedor.',
  },
];

export const forBusinesses = {
  title: 'Para profissionais e negócios',
  lead: 'Organize agenda, orçamentos e encomendas em um só lugar, sem pagar comissão sobre o que você vende.',
  points: [
    'O uso essencial é gratuito: perfil, agenda, orçamentos e pedidos.',
    'Sem comissão ou taxa sobre os seus atendimentos e vendas.',
    'Catálogo opcional: sem itens cadastrados, você continua recebendo pedidos de orçamento e contato pelo WhatsApp.',
    'Encontrou seu negócio já listado? Reivindique o perfil com verificação pelo telefone ou e-mail comercial.',
    'Planos opcionais trazem recursos de produtividade e visibilidade, sem leilão de posição nem garantia de topo na busca.',
  ],
  cta: 'Divulgar meu negócio',
} as const;

export const trust = {
  title: 'Confiança que dá para conferir',
  points: [
    {
      title: 'Origem dos perfis',
      text: 'Perfis ainda não reivindicados pelo responsável são identificados como tal e mostram só informações básicas.',
    },
    {
      title: 'Avaliações de quem contratou',
      text: 'Só é possível avaliar depois de uma contratação concluída pela plataforma.',
    },
    {
      title: 'Privacidade',
      text: 'Endereço exato e coordenadas nunca aparecem em páginas públicas. A localização só é usada com o seu consentimento.',
    },
    {
      title: 'Sem publicidade',
      text: 'Não há anúncios nem espaços patrocinados. Os resultados seguem critérios de busca explicados.',
    },
  ],
} as const;

export const directPayment = {
  title: 'Pagamento direto com quem faz',
  text: 'O pagamento é combinado e feito diretamente com o profissional ou o negócio, pelo meio que vocês preferirem, como Pix, dinheiro ou cartão na maquininha do próprio negócio.',
  note: 'O Bora Marca não processa, não guarda e não divide pagamentos, e nunca pede os dados do seu cartão.',
} as const;

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export const faq: readonly FaqItem[] = [
  {
    question: 'O agendamento precisa ser aprovado pelo profissional?',
    answer:
      'Não. Ao escolher um horário livre e confirmar, o agendamento fica confirmado na hora. Antes de confirmar, você vê duração, preço de referência e condições de cancelamento.',
  },
  {
    question: 'Como cancelo ou troco um horário?',
    answer:
      'Cancele pelo app ou pela versão web. O horário é liberado imediatamente e você pode escolher outro com o mesmo profissional.',
  },
  {
    question: 'Como funciona o pagamento?',
    answer:
      'Diretamente entre você e o profissional ou negócio. O Bora Marca não cobra, não processa pagamentos e não fica com parte do valor.',
  },
  {
    question: 'O que é um perfil não reivindicado?',
    answer:
      'É um perfil criado a partir de informações públicas e ainda não assumido pelo responsável pelo negócio. Ele mostra apenas nome, categoria, cidade e a origem da informação, sem verificação.',
  },
  {
    question: 'Quem pode avaliar um profissional?',
    answer:
      'Somente quem concluiu uma contratação pela plataforma. Não há como comprar avaliações nem posições na busca.',
  },
  {
    question: 'Quais cidades são atendidas?',
    answer:
      'O Bora Marca começa por Socorro-SP. Novas cidades serão ativadas aos poucos e anunciadas aqui.',
  },
  {
    question: 'O WhatsApp faz parte da contratação?',
    answer:
      'O WhatsApp é um atalho para conversar com o profissional. Abrir o WhatsApp não envia, não confirma e não registra nada na plataforma.',
  },
];
