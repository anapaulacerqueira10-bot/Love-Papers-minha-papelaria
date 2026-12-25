/* Identidade visual: paleta neutra única e a assinatura da marca (rosa de traço fino).
 * Carregado antes dos demais scripts. As variáveis de css/styles.css repetem estes valores. */
(function () {
  'use strict';
  var PD = window.PD = window.PD || {};

  PD.cor = {
    // neutros
    papel: '#faf7f2', branco: '#fffdfa', areiaClara: '#f2ece3', areia: '#e6dbcc', linha: '#c9b9a9',
    nudeClaro: '#f0e3da', nude: '#dbc0b0', taupe: '#a38f80', taupeEscuro: '#766356', cafe: '#3f322c',
    // acentos discretos: rosé queimado, sálvia e champanhe
    rose: '#b77b6f', roseEscuro: '#8c5047',
    salviaClara: '#d5dacb', salvia: '#99a48d', salviaEscura: '#5e6a54',
    champanheClaro: '#eee2ca', champanhe: '#bfa275'
  };

  // Rosa de traço fino, centrada em (0,0), raio aproximado 50: mancha de cor + desenho a linha.
  PD.rosa = {
    mancha: 'M-28 -38C-6 -56 30 -48 40 -24C58 -2 50 30 27 42C6 56 -30 48 -42 23C-56 1 -50 -26 -28 -38Z',
    linhas: 'M-28 -38C-6 -56 30 -48 40 -24M42 -20C56 2 49 30 27 42M21 45C0 55 -29 47 -41 25M-43 19C-54 -2 -48 -25 -31 -36' +
      'M-24 -14C-17 -35 19 -35 27 -10C33 13 12 31 -9 27C-27 22 -30 3 -21 -8' +
      'M-14 5C-19 -15 5 -25 16 -11C24 3 11 19 -2 16C-13 13 -13 0 -4 -5C3 -9 10 -3 6 3' +
      'M-27 18C-13 39 19 40 35 14'
  };
})();
