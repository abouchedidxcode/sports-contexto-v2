import type { Cut, Gear, Look, Paint } from "@/collage/contract/figure";
import { franchiseJersey } from "@/components/arcade/jerseyTrim";

type Entry = readonly [id:string,height:number,weight:number,team:string,cut:Cut,style:Look["style"],gear:Gear[]];
const roster:Entry[]=[
  ["muggsy-bogues",63,136,"CHA","loose","handler",["wristbands"]],
  ["allen-iverson",72,165,"PHI","baggy","slasher",["armSleeve"]],
  ["michael-jordan",78,216,"CHI","loose","flyer",["wristbands"]],
  ["kevin-durant",83,240,"OKC","slim","shooter",["legSleeves"]],
  ["shaquille-o-neal",85,325,"LAL","baggy","tower",[]],
  ["yao-ming",90,310,"HOU","baggy","post",["kneePads"]],
  ["manute-bol",91,200,"WAS","short","tower",["longSocks"]],
  ["james-harden",77,220,"HOU","slim","handler",["armSleeve"]],
  ["dikembe-mutombo",86,245,"DEN","loose","tower",["kneePads"]],
  ["gary-payton",76,180,"SEA","loose","stopper",["wristbands"]],
];
export function model(i:number):{look:Look;paint:Paint}{
  const [id,height,weight,code,cut,style,gear]=roster[i]!;
  const {body:jersey,trim,trim2:piping}=franchiseJersey(code);
  const look:Look={id,height:height*2.54,weight:weight*.45359237,source:"profile",cut,style,hand:i===7?"L":"R",gear};
  return {look,paint:{jersey,trim,piping,code,skin:null}};
}
