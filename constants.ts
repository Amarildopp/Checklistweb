
import { BranchType, HazardSource } from './types';

export const STRUCTURE_OPTIONS = [
  "Alvenaria",
  "Estrutura metálica",
  "Mista",
  "Cobertura laje",
  "Cobertura telha cerâmica",
  "Cobertura telha metálica",
  "Iluminação natural",
  "Iluminação artificial",
  "Iluminação mista",
  "Ventilação natural",
  "Ventilação artificial",
  "Ventilação mista"
];

export const FREQUENCY_OPTIONS = [
  "Diária",
  "Semanal",
  "Mensal",
  "Anual",
  "Eventual",
  "Outro"
];

export const EXPOSURE_TIME_OPTIONS = [
  "Habitual",
  "Menor que 1 hora/dia",
  "1 a 3 horas/dia",
  "3 a 4 horas/dia",
  "Maior que 5 horas/dia"
];

// Mapeamento simples de sugestões de controle baseadas em palavras-chave ou nomes exatos de perigos
export const SUGGESTED_CONTROLS: Record<string, string[]> = {
  "Ruído": [
    "Protetor auricular tipo concha (CA válido)",
    "Protetor auricular de inserção (CA válido)",
    "Enclausuramento da fonte de ruído",
    "Manutenção preventiva de máquinas"
  ],
  "Calor": [
    "Pausas para descanso térmico",
    "Hidratação constante",
    "Ventilação artificial",
    "Barreira física contra calor radiante"
  ],
  "Trabalho em altura": [
    "Cinto de segurança tipo paraquedista",
    "Linha de vida",
    "Andaime conforme NR-18",
    "Treinamento NR-35"
  ],
  "Instalação elétrica": [
    "Aterramento elétrico",
    "Dispositivo DR (Diferencial Residual)",
    "Quadros elétricos trancados e sinalizados",
    "Manutenção por profissional habilitado (NR-10)"
  ],
  "Produtos químicos": [
    "Uso de Luvas de proteção química",
    "Uso de Respirador adequado",
    "Óculos de proteção",
    "Ventilação exaustora",
    "FISPQ disponível no local"
  ],
  "Piso escorregadio": [
    "Uso de botas de segurança antiderrapantes",
    "Sinalização de piso molhado",
    "Limpeza constante"
  ],
  "Máquinas e equipamentos rotativos": [
    "Proteção de partes móveis",
    "Botão de parada de emergência",
    "Sensores de presença",
    "Treinamento operacional"
  ],
  "Poeira": [
    "Uso de máscara PFF2",
    "Umidificação do ambiente",
    "Ventilação local exaustora"
  ],
  "Sílica": [
    "Uso de máscara PFF2/PFF3",
    "Umidificação durante o corte",
    "Sistema de exaustão"
  ],
  "Ergonomia": [
    "Mobiliário ajustável (Cadeira/Mesa)",
    "Pausas regulares",
    "Ginástica laboral",
    "Apoio para os pés",
    "Suporte de monitor"
  ],
  "Levantamento de cargas": [
    "Auxílio mecânico para transporte",
    "Treinamento de postura",
    "Fracionamento da carga"
  ],
  "Biológico": [
    "Uso de luvas descartáveis",
    "Higienização constante das mãos",
    "Esquema vacinal atualizado",
    "Descarte correto de resíduos"
  ],
  "Vibração": [
    "Luvas antivibração",
    "Assentos com amortecimento",
    "Rodízio de atividades"
  ],
  "Radiação solar": [
    "Protetor solar",
    "Chapéu ou boné com proteção",
    "Manga longa",
    "Óculos de sol"
  ]
};

// Helper function to get suggestions for a hazard name
export const getControlsForHazard = (hazardName: string): string[] => {
  // Try exact match
  if (SUGGESTED_CONTROLS[hazardName]) return SUGGESTED_CONTROLS[hazardName];
  
  // Try keyword match
  const lowerName = hazardName.toLowerCase();
  for (const key in SUGGESTED_CONTROLS) {
    if (lowerName.includes(key.toLowerCase())) {
      return SUGGESTED_CONTROLS[key];
    }
  }

  // Default suggestions if nothing matches specific keys
  if (lowerName.includes("postura") || lowerName.includes("repetitiva") || lowerName.includes("sentada") || lowerName.includes("pé") || lowerName.includes("teclado")) {
      return SUGGESTED_CONTROLS["Ergonomia"];
  }

  if (lowerName.includes("carga") || lowerName.includes("transporte manual")) {
      return SUGGESTED_CONTROLS["Levantamento de cargas"];
  }

  if (lowerName.includes("empilhadeira") || lowerName.includes("autopropelido")) {
      return ["Treinamento de operador", "Sinalização de segurança", "Manutenção preventiva", "Cinto de segurança"];
  }

  return ["EPI adequado ao risco", "Treinamento específico", "Sinalização de segurança"];
};

export const HAZARDS_BY_BRANCH: Record<string, HazardSource[]> = {
  [BranchType.CONSTRUCTION]: [
    { name: "Acidentes com objetos pontiagudos", source: "Durante o manuseio de ferramentas e vergalhões expostos." },
    { name: "Calor natural", source: "Durante atividades externas sob sol direto." },
    { name: "Radiação ultravioleta", source: "Durante trabalho exposto ao sol sem barreira física." },
    { name: "Trabalho de pé por longo período", source: "Durante execução contínua das tarefas em pé." },
    { name: "Cimento (cal)", source: "Durante manipulação de argamassa com contato direto na pele." },
    { name: "Trabalho em altura", source: "Durante uso de andaimes e escadas sem proteção adequada." },
    { name: "Máquinas e equipamentos rotativos", source: "Durante operação de serras, betoneiras e ferramentas elétricas." },
    { name: "Ruído", source: "Durante uso de equipamentos pneumáticos e elétricos." },
    { name: "Sílica livre cristalizada", source: "Durante corte de alvenaria e concreto com geração de poeira." },
    { name: "Queda de materiais/objetos", source: "Durante movimentação ou armazenamento inadequado de materiais." },
    { name: "Levantamento manual de cargas", source: "Durante transporte manual de cargas pesadas." }
  ],
  [BranchType.WORKSHOP]: [
    { name: "Instalação elétrica", source: "Durante contato com fiação danificada ou quadros sem proteção." },
    { name: "Ruído", source: "Durante operação de esmeril, tornos e furadeiras." },
    { name: "Óleos minerais / gasolina / diesel", source: "Durante lubrificação, lavagem ou abastecimento." },
    { name: "Sistemas pressurizados", source: "Durante uso de compressores e tanques de pressão." },
    { name: "Partes móveis de máquinas", source: "Durante operação de tornos, serras e prensas." },
    { name: "Superfície aquecida", source: "Durante contato com peças de motor aquecidas." },
    { name: "Projeção de partículas", source: "Durante esmerilhamento e corte de metais." },
    { name: "Vibração em mãos e braços", source: "Durante uso de ferramentas vibratórias." }
  ],
  [BranchType.KITCHEN]: [
    { name: "Calor natural / Calor", source: "Durante trabalho em ambientes quentes ou próximos a fontes térmicas." },
    { name: "Superfície aquecida", source: "Durante contato com chapas, panelas e equipamentos quentes." },
    { name: "Respingos aquecidos", source: "Durante frituras e manipulação de líquidos quentes." },
    { name: "Objetos afiados", source: "Durante uso de facas e utensílios de corte." },
    { name: "Piso escorregadio", source: "Durante circulação em áreas com óleo ou água no piso." },
    { name: "Vazamento de GLP", source: "Durante uso de botijões com instalação inadequada." },
    { name: "Trabalho de pé por longo período", source: "Durante atendimento ou preparo contínuo de alimentos." }
  ],
  [BranchType.OFFICE]: [
    { name: "Postura sentada por longo período", source: "Durante atividades contínuas no computador." },
    { name: "Trabalho com teclado e outros dispositivos de entrada de dados", source: "Durante trabalho prolongado em teclado." },
    { name: "Assento inadequado", source: "Durante uso de cadeira sem ajuste." },
    { name: "Encosto inadequado", source: "Durante apoio lombar insuficiente." },
    { name: "Instalação elétrica", source: "Durante uso de tomadas múltiplas e extensões." }
  ],
  [BranchType.CLEANING]: [
    { name: "Umidade", source: "Durante manuseio de roupas molhadas e vapores." },
    { name: "Levantamento de cargas", source: "Durante transporte de cestos de roupa." },
    { name: "Produtos químicos", source: "Durante uso de alvejantes, detergentes e sanitizantes." },
    { name: "Piso escorregadio", source: "Durante circulação em áreas molhadas." }
  ],
  [BranchType.RURAL]: [
    { name: "Animais peçonhentos", source: "Durante trabalho em campo aberto." },
    { name: "Radiação solar", source: "Durante atividades a céu aberto." },
    { name: "Agrotóxicos", source: "Durante preparação e aplicação de defensivos." },
    { name: "Ferramentas manuais", source: "Durante uso de enxadas e foices." },
    { name: "Ruído", source: "Durante operação de tratores." }
  ],
  [BranchType.RETAIL]: [
    { name: "Trabalho em pé", source: "Durante atendimento ao cliente." },
    { name: "Stress", source: "Durante picos de atendimento e contato com público." },
    { name: "Queda de nível", source: "Durante uso de escadas para estoque." }
  ],
  [BranchType.TRANSPORT]: [
    { name: "Acidente de trânsito", source: "Durante o percurso em vias públicas." },
    { name: "Vibração de corpo inteiro", source: "Durante a condução do veículo." },
    { name: "Postura sentada", source: "Durante longas jornadas de direção." },
    { name: "Ruído", source: "Ruído do motor e trânsito externo." }
  ],
  [BranchType.LOGISTICS]: [
    { name: "Trabalho de pé", source: "Durante a permanência em pé por longos períodos nas atividades de separação, conferência e movimentação de materiais." },
    { name: "Transporte manual de cargas", source: "Durante o levantamento, transporte e posicionamento manual de caixas, fardos e demais materiais no estoque." },
    { name: "Equipamento autopropelido", source: "Durante a circulação e operação de equipamentos autopropelidos para movimentação de pallets e cargas no armazém." },
    { name: "Ruído", source: "Durante a operação contínua de empilhadeiras, caminhões, compressores e demais equipamentos na área de estocagem e docas." },
    { name: "Vibração de corpo inteiro", source: "Durante a condução de empilhadeiras e outros equipamentos autopropelidos sobre pisos irregulares e docas." },
    { name: "Frequente ação de puxar/empurrar cargas", source: "Durante a movimentação manual de carrinhos, paleteiras manuais e estruturas com rodízios para deslocamento de materiais." },
    { name: "Queda de objetos", source: "Durante o armazenamento e retirada de materiais em prateleiras altas, porta-pallets e empilhamentos instáveis." },
    { name: "Carga suspensa", source: "Durante elevação, movimentação e permanência de pallets e materiais suspensos por empilhadeiras ou talhas na área de estocagem e docas." }
  ],
  [BranchType.HEALTH]: [
    { name: "Agentes Biológicos", source: "Contato com pacientes e fluidos corporais." },
    { name: "Perfurocortantes", source: "Manuseio de agulhas e bisturis." },
    { name: "Stress", source: "Tomada de decisão sob pressão." }
  ],
  [BranchType.OTHER]: [
    { name: "Outro perigo", source: "A descrever." }
  ]
};

export const MOCK_PDF_DATA = {
  companyName: "Construtora Exemplo Ltda",
  code: "C-2024-001",
  sectors: [
    {
      id: "sec_1",
      name: "Administrativo",
      functions: ["Assistente Administrativo", "Gerente"]
    },
    {
      id: "sec_2",
      name: "Obras",
      functions: ["Pedreiro", "Servente", "Mestre de Obras"]
    }
  ],
  workers: [
    { id: "w1", name: "João Silva", role: "Pedreiro", sectorId: "sec_2" },
    { id: "w2", name: "Maria Oliveira", role: "Assistente Administrativo", sectorId: "sec_1" },
    { id: "w3", name: "Carlos Souza", role: "Servente", sectorId: "sec_2" },
    { id: "w4", name: "Ana Pereira", role: "Gerente", sectorId: "sec_1" },
    { id: "w5", name: "Pedro Santos", role: "Mestre de Obras", sectorId: "sec_2" }
  ]
};
