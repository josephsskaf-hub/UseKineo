// FECHAR-PREMIO-POR-POST-0712 — 1 linha para ligar/desligar o prêmio antigo de /api/post-reward.
// Enquanto false, a rota recusa antes de inserir em post_rewards ou somar créditos, grava post_reward_closed_0712,
// e o cartão de reivindicação em GenerateClient some junto. O programa novo (lib/postToEarnGrant.ts) segue intacto.
export const PREMIO_POR_POST_ANTIGO_0712 = false
