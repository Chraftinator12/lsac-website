// UI workflow. Supabase independently verifies actor, character, role and contract state.
export const isSalesCompany=office=>office==='lsac'||office==='dynasty8';
export const canCreateSale=(office,staff)=>isSalesCompany(office)&&staff===true;
export function saleAccess(office,character,sale){
 const ownBuyer=Boolean(character)&&sale.buyer_character===character;
 const ownSeller=Boolean(character)&&sale.seller_character===character;
 const buyer=office==='government'&&ownBuyer;
 const seller=isSalesCompany(office)&&sale.office===office&&ownSeller;
 const visible=office==='government'?(ownBuyer||ownSeller):seller;
 return {visible,sign:buyer&&sale.status==='offered',decline:buyer&&sale.status==='offered',withdraw:seller&&sale.status==='offered',complete:seller&&sale.status==='signed'};
}
