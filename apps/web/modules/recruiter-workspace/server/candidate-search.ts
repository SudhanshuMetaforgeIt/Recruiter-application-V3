import type { Prisma } from '@prisma/client';

/** Each word may match a different field. Experience uses decimal years. */
export function candidateSearch(search: string): Prisma.CandidateWhereInput {
 let text=search.trim();const clauses:Prisma.CandidateWhereInput[]=[];
 const range=/(?:\bexp(?:erience)?\s*:?\s*)?(\d{1,2}(?:\.\d{1,2})?)\s*(?:-|–|to)\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:years?|yrs?)\b/i;
 const years=/(?:\bexp(?:erience)?\s*:?\s*)?(\d{1,2}(?:\.\d{1,2})?)\s*(\+)?\s*(?:years?|yrs?)\b/i;
 const match=text.match(range);const exact=text.match(years);
 if(match){const a=Number(match[1]),b=Number(match[2]);clauses.push({totalExperienceYears:{gte:Math.min(a,b),lte:Math.max(a,b)}});text=text.replace(match[0],' ');}
 else if(exact){const value=Number(exact[1]);clauses.push({totalExperienceYears:exact[2]?{gte:value}:{equals:value}});text=text.replace(exact[0],' ');}
 const terms=text.match(/"[^"]+"|\S+/g)??[];
 for(const raw of terms.slice(0,15)){
 const term=raw.replace(/^"|"$/g,'');if(!term)continue;
 const fields=['firstName','lastName','email','candidateCode','phone','alternatePhone','currentLocation','currentCompany','currentDesignation','primarySkill','skillsText','technologies'] as const;
 const or:Prisma.CandidateWhereInput[]=fields.map(field=>({[field]:{contains:term}}));
 or.push({skills:{some:{skill:{name:{contains:term}}}}},{searchIndex:{is:{searchText:{contains:term}}}});
 if(/^\d{1,2}(?:\.\d{1,2})?$/.test(term))or.push({totalExperienceYears:{equals:Number(term)}});
 clauses.push({OR:or});
 }
 return clauses.length?{AND:clauses}:{};
}

export async function refreshCandidateSearchIndex(tx: Prisma.TransactionClient, candidateId: bigint) {
 const candidate=await tx.candidate.findUnique({where:{id:candidateId},include:{skills:{include:{skill:true}}}});
 if(!candidate)return;
 const searchText=[candidate.firstName,candidate.lastName,candidate.email,candidate.phone,candidate.alternatePhone,candidate.candidateCode,candidate.currentDesignation,candidate.currentLocation,candidate.currentCompany,candidate.primarySkill,candidate.skillsText,candidate.technologies,...candidate.skills.map(s=>s.skill.name)].filter(Boolean).join(' ');
 await tx.candidateSearchIndex.upsert({where:{candidateId},create:{candidateId,searchText},update:{searchText}});
}
