import { JOINTS, type Rig, type Look, type Paint } from "@/collage/contract/figure";
export const look:Look={id:"michael-jordan",height:198,weight:98,source:"profile",hand:"R",style:"flyer",cut:"loose",gear:[]};
export const paint:Paint={skin:null,jersey:"#ef351e",trim:"#16131a",piping:"#faf1d9",code:"CHI"};
export const rig: Rig={
  bones:{body:1.61,head:.74,neck:.094,chest:.16,spine:.29,waist:.115,shoulders:.397,hips:.223,upperArm:.315,
    forearm:.27,hand:.199,thigh:.422,shin:.416,ankle:.104,foot:.28,mass:.48},
  at:{
    hips:[0,.82,0],waist:[.02,.94,.033],chest:[.097,1.22,.11],neck:[.14,1.37,.144],head:[.164,1.46,.18],
    shoulderR:[-.092,1.31,.18],elbowR:[-.365,1.18,.25],wristR:[-.547,1.003,.333],
    shoulderL:[.303,1.29,.08],elbowL:[.53,1.136,.04],wristL:[.78,1.055,.14],
    hipR:[-.11,.82,0],kneeR:[-.337,.505,.123],ankleR:[-.476,.104,.101],toeR:[-.548,.049,.29],
    hipL:[.11,.82,0],kneeL:[.375,.506,.106],ankleL:[.432,.104,-.011],toeL:[.54,.049,.14],
  },
  turn:Object.fromEntries(JOINTS.map(j=>[j,[0,0,0,1] as const])) as Rig["turn"],
  handL:"open",handR:"flat",ball:null,
};
