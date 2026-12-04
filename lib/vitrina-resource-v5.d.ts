export type VitrinaCounts={yes:number;no:number;controlledYes:number;controlled:number;outside:number;mode:number;position:number;federal:number;specialty:number;specialtyAll:number};
export type VitrinaFlag={key:"mode"|"position"|"federal"|"specialty"|"participation";bit:number;letter:string;label:string;meaning:string;action:string};
export const VITRINA_FLAGS:VitrinaFlag[];
export function sourcePass(mask:number):boolean;
export function resourceStatus(mask:number):"outside"|"pass"|"fail";
export function emptyVitrinaCounts():VitrinaCounts;
export function countVitrinaResources(rows:{mask:number}[]):VitrinaCounts;
export function sumVitrinaCounts(rows:VitrinaCounts[]):VitrinaCounts;
export function vitrinaRate(n:number,d:number):number|null;

export type VitrinaSort="name"|"total"|"controlled"|"yes"|"no"|"outside"|"rate"|"reportRate"|"mode"|"position"|"federal"|"specialty";
export type VitrinaSortDirection="asc"|"desc";
export function compareVitrinaOrganizations(a:VitrinaCounts&{name:string;code:string},b:VitrinaCounts&{name:string;code:string},key:VitrinaSort,direction:VitrinaSortDirection):number;

export type VitrinaTone="neutral"|"critical"|"low"|"partial"|"good";
export function vitrinaCoverageTone(n:number,d:number):VitrinaTone;
export function vitrinaIssueTone(n:number,d:number):VitrinaTone;
