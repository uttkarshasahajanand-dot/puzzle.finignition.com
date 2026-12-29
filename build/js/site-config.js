// Display ad unit codes live in build/build.py (AD_UNITS), which writes them into the pages.
window.SITE_CONFIG = {
  gamNetworkCode: "23395801516",                      // Google Ad Manager
  gamDisplayUnits: {                                  // ad position: ad unit code in Ad Manager
    bfg_top: "finignition.com_d1",
    bfg_quiz_start: "finignition.com_d2",
    bfg_result: "finignition.com_d2",
    bfg_quiz_home: "finignition.com_d3",
    bfg_content: "finignition.com_d3"
  },
  gamRewardedUnit: "finignition.com_reward",
  gamInterstitialUnit: "finignition.com_inter",
  gamGameInterstitialUnit: "finignition.com_inter",
  analyticsId: "",     // "G-XXXXXXXXXX"
  googleAdsId: "",     // "AW-XXXXXXXXXXX"
  rewardCoins: 5       // coins given for a watched rewarded ad
};
