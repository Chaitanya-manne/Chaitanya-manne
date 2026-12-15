import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
const root = new URL('./',import.meta.url);
const cfg = JSON.parse(await readFile(new URL('config.json',root)));
if (!process.env.GITHUB_TOKEN) {
  console.log('No GITHUB_TOKEN supplied. Keeping the existing snapshot or offline sample.');
  process.exit(0);
}
async function query(body, variables) {
  const r = await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+process.env.GITHUB_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({query:body,variables})});
  if (!r.ok) throw Error('GitHub HTTP '+r.status);
  const result=await r.json();
  if(result.errors) throw Error(result.errors.map(e=>e.message).join(', '));
  return result.data;
}
const user=cfg.username;
const {user:account}=await query(`query($user:String!){user(login:$user){login followers{totalCount} contributionsCollection{totalCommitContributions totalPullRequestContributions totalIssueContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}`,{user});
if(account?.login.toLowerCase()!==user.toLowerCase()) throw Error('Profile mismatch');
const c=account.contributionsCollection;
const snapshot={username:account.login,followers:account.followers.totalCount,commits:c.totalCommitContributions,prs:c.totalPullRequestContributions,issues:c.totalIssueContributions,total:c.contributionCalendar.totalContributions,weeks:c.contributionCalendar.weeks.map(w=>w.contributionDays),stars:0,repos:0,languages:{},projects:{}};
let after=null;
do {
 const {user:{repositories:r}}=await query(`query($user:String!,$after:String){user(login:$user){repositories(first:50,after:$after,privacy:PUBLIC,ownerAffiliations:OWNER){pageInfo{endCursor hasNextPage} nodes{nameWithOwner url stargazerCount primaryLanguage{name} languages(first:100){pageInfo{hasNextPage endCursor} edges{size node{name}}}}}}}`,{user,after});
 for(const repo of r.nodes){
   snapshot.stars+=repo.stargazerCount; snapshot.repos++;
   let langs=repo.languages;
   while(true){
     for(const {node,size} of langs.edges) snapshot.languages[node.name]=(snapshot.languages[node.name]??0)+size;
     if(!langs.pageInfo.hasNextPage)break;
     const [owner,name]=repo.nameWithOwner.split('/');
     langs=(await query(`query($owner:String!,$name:String!,$after:String!){repository(owner:$owner,name:$name){languages(first:100,after:$after){pageInfo{hasNextPage endCursor} edges{size node{name}}}}}`,{owner,name,after:langs.pageInfo.endCursor})).repository.languages;
   }
   snapshot.projects[repo.url.toLowerCase()]={language:repo.primaryLanguage?.name};
 }
 after=r.pageInfo.hasNextPage?r.pageInfo.endCursor:null;
}while(after);
await mkdir(new URL('data/',root),{recursive:true});
await writeFile(new URL('data/github.tmp',root),JSON.stringify(snapshot));
await rename(new URL('data/github.tmp',root),new URL('data/github.json',root));
