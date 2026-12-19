export const LEGACY_GROUNDED_HASH = '6b071cd33e509d671acb13166911a2d6170b0b4f827d1c3bd143de0c74b0be56';
export const PHYSICS_HASH = '31f7bdec10341aa950d7a005c9777484757e78dd2bd7f5fa2f14f223b07f85ac';
export const LEGACY_FLAT_HASH = 'ba3f61df8cbe3b194baf70ebaea1a537edef48054e2866064b3b687cc5160df5';
export const PROFILE_HASHES = Object.freeze({
  pool: '00cbb0c7f887a1edfcb1f315f19b8a4bd8a7b80da20151b892f566fec94d7159',
  snooker: '11f7daf7bb48d0e4e448d0febfe77183a379d8727ccf2cb22281d072052ac245',
});
export const GEOMETRY_HASHES = Object.freeze({
  pool: '2865ad26ec82fd32775dc4a9dee3adbdb9c3e3718d2be9934aba4eed5e813e8d',
  snooker: '0e21e4f59c7e3803125e118d0a465aed80ae153be4fd1cfe580906cb364ac53d',
});
export const PARAMETER_HASHES = Object.freeze({
  pool: '3d3eb7e1ac828223fbf943513498ea02c79cd3253bb2e5936fe141125fdc9c29',
  snooker: '4417833a23c4fe7fee162d412cd3dc844f6715a305a07d4d3964185904f440ca',
});

const current = Object.freeze({file:'rookie-billiards.wasm', profiles:PROFILE_HASHES, parameters:PARAMETER_HASHES});
const historical = {
  profiles:Object.freeze({...PROFILE_HASHES, snooker:'5fbc1196fa3c77f5178bdfd02ea4f91435dcf60b9782f94aa47a7f3678b790da'}),
  parameters:Object.freeze({...PARAMETER_HASHES, snooker:'9d00c2ed006591ff2858c774930543ac6abdf1ae35811080f01373440788a4b5'}),
  snookerRail:0.78,
};
export function physicsVersion(hash:string) {
  switch(hash) {
    case PHYSICS_HASH: return current;
    case LEGACY_FLAT_HASH: return {...historical,file:'legacy-flat.wasm'};
    case LEGACY_GROUNDED_HASH: return {...historical,file:'legacy-grounded.wasm'};
    default: return null;
  }
}
