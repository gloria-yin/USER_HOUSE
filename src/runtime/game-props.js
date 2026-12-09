// Catalog synced from assets/pixel-art-library/游戏道具.txt.
export const GAME_PROP_DEFINITIONS = Object.freeze([{"game":"俄罗斯方块","title":"防手滑气垫","desc":"每次开局自带1次“自动防顶死”，方块触顶时自动消除最底下一行并继续。","gameId":"tetris"},{"game":"俄罗斯方块","title":"预知之眼","desc":"预览窗口的“下一个方块”显示数量默认+1。","gameId":"tetris"},{"game":"贪吃蛇","title":"先天大蛇","desc":"开局自带3格初始长度（直接拿基础分）。","gameId":"snake"},{"game":"贪吃蛇","title":"防撞安全帽","desc":"每局自动抵挡1次撞墙，触发时蛇身原地掉头或穿墙到另一侧。","gameId":"snake"},{"game":"贪吃蛇","title":"磁力舌头","desc":"当蛇头经过食物旁边1格时，自动把食物吸进嘴里。","gameId":"snake"},{"game":"2048","title":"幸运刷新","desc":"每次滑动后新生成的数字，出现4的概率永久提升15%。","gameId":"game2048"},{"game":"2048","title":"死里逃生","desc":"棋盘填满且无路可走时，每局自动消除场上最小的一个数字。","gameId":"game2048"},{"game":"合成大西瓜","title":"开局大果","desc":"开局前3个掉落的水果保底是第二/第三大的，不出现最小的。","gameId":"watermelon"},{"game":"合成大西瓜","title":"防溢护栏","desc":"警戒线触发后自动随机消掉一个水果。","gameId":"watermelon"},{"game":"翻牌记忆","title":"开局偷瞄","desc":"开局时所有卡牌自动正面展示1.5秒后再盖上。","gameId":"memory"},{"game":"翻牌记忆","title":"直觉微光","desc":"连续翻错2次后，第3次翻开第一张牌时，它的另一半会微微闪烁0.5秒。","gameId":"memory"},{"game":"跳一跳","title":"精准辅助线","desc":"按住蓄力时，自动在落点位置显示一个极淡的半透明参考点（仅前5跳生效）。","gameId":"jump"},{"game":"跳一跳","title":"边缘救星","desc":"跳到方块边缘即将倾倒时，自动触发1次“稳住重心”不掉落（回到当前位置的中心）。","gameId":"jump"},{"game":"搭木板","title":"宽容判定","desc":"木板对齐的“完美（Perfect）”判定误差范围放宽15%。","gameId":"plank"},{"game":"搭木板","title":"开局地基","desc":"开局自带前3层完美对齐的木板。","gameId":"plank"},{"game":"数独","title":"免费填空","desc":"开局自动帮玩家填好3个正确的空格。","gameId":"sudoku"},{"game":"数独","title":"开局高亮","desc":"自动高亮显示场上剩余数量最少（最容易填）的那个数字。","gameId":"sudoku"},{"game":"祖玛","title":"开局减速","desc":"珠子滚出轨道的前5秒，移动速度降低30%。","gameId":"zuma"},{"game":"祖玛","title":"回退护盾","desc":"珠子距离终点洞口仅剩10%距离时，每局自动触发1次全体珠子倒退一小段。","gameId":"zuma"},{"game":"U了个U","title":"额外卡槽","desc":"底部槽位开局自动自带1个半透明的“临时溢出位”（多一个格子）。","gameId":"uyangle"},{"game":"U了个U","title":"开局三消","desc":"开局自动从顶层消除1组相同的方块。","gameId":"uyangle"},{"game":"扫雷","title":"防雷靴","desc":"每局自动抵挡1次误触地雷，触发后该格自动插上红旗并继续游戏。","gameId":"minesweeper"},{"game":"扫雷","title":"免费排雷","desc":"开局自动在棋盘上随机标出2颗真实地雷的红旗。","gameId":"minesweeper"},{"game":"拧螺丝","title":"开局空位","desc":"开局自动在上方多解锁1个盒子。","gameId":"screw"},{"game":"拧螺丝","title":"颜色提示","desc":"当某块挡板只剩最后一颗螺丝时，该螺丝自动发光提示。","gameId":"screw"},{"game":"消灭星星","title":"单星清理","desc":"关卡结算时，场上剩余的最后1颗孤立星星自动消除（算入完美通关奖励）。","gameId":"popstar"},{"game":"消灭星星","title":"保底分数","desc":"每关开局自带100点基础积分。","gameId":"popstar"},{"game":"倒瓶子","title":"备用空瓶","desc":"每局开局自动多赠送1个临时空瓶。","gameId":"watersort"},{"game":"倒瓶子","title":"防死局提示","desc":"赠送10次提示。","gameId":"watersort"},{"game":"泡泡龙","title":"开局清理","desc":"开局自动震落最底部悬空的2个泡泡。","gameId":"paopao"},{"game":"泡泡龙","title":"幸运彩球","desc":"每发射15个泡泡，第16个必定自动变成可消除任意颜色的彩虹泡泡。","gameId":"paopao"},{"game":"1010","title":"自动清行","desc":"陷入死局放不下任何方块时，每局自动清空包含方块最少的一行或一列。","gameId":"game1010"},{"game":"1010","title":"小块偏爱","desc":"刷新出1x1单格方块的概率提升10%。","gameId":"game1010"},{"game":"土耳其方块","title":"防顶死炸弹","desc":"方块即将顶到天花板时，每局自动触发1次将最顶层的一个长条方块震碎成单格。","gameId":"turkey"},{"game":"土耳其方块","title":"预览增强","desc":"自动用不同颜色区分下一行即将升起的方块长度。","gameId":"turkey"},{"game":"无尽蜘蛛纸牌","title":"开局翻牌","desc":"开局自动额外翻开2张暗牌。","gameId":"spider"},{"game":"无尽蜘蛛纸牌","title":"顺子磁场","desc":"发牌时，新发出的牌与当前桌面最底端牌能接上的概率微调提升。","gameId":"spider"},{"game":"连连看","title":"时间沙漏","desc":"初始倒计时自动增加10秒。","gameId":"linklink"},{"game":"连连看","title":"发呆提示","desc":"超过5秒没有点击操作时，自动用呼吸灯高亮1对可消除的图案。","gameId":"linklink"},{"game":"像素鸟","title":"羽毛护体","desc":"每局自动抵挡1次擦碰水管（触发后小鸟闪烁无敌1秒并穿过去）。","gameId":"flappybird"},{"game":"像素鸟","title":"平稳起步","desc":"开局前3根水管的高度落差变小，几乎呈水平排列。","gameId":"flappybird"},{"game":"数字华容道","title":"开局归位","desc":"打乱拼图时，数字“1”和“2”必定已经处于正确位置。","gameId":"numberklotski"},{"game":"数字华容道","title":"步数折扣","desc":"最终结算评级时，总步数自动减免5步。","gameId":"numberklotski"},{"game":"双人飞行棋","title":"起飞特权","desc":"开局第一回合，掷出5或6都能起飞（默认仅6起飞）。","gameId":"ludo"},{"game":"双人飞行棋","title":"顺风尾流","desc":"你的飞机刚好停在 Char 的飞机后面1格时，下一回合点数自动+1。","gameId":"ludo"},{"game":"猜数字","title":"开局排雷","desc":"开局系统自动帮你排除1个绝对不在答案里的数字（数字按钮有×）。","gameId":"guessnumber"},{"game":"猜数字","title":"首轮提示","desc":"第一轮猜完后，除了常规的几A几B，额外提示答案中最大的数字是奇数还是偶数。","gameId":"guessnumber"},{"game":"井字棋","title":"先手特权","desc":"猜拳决定先后手时，你获胜的概率提升至70%。","gameId":"tictactoe"},{"game":"井字棋","title":"中心引力","desc":"如果你是后手且 Char 没有占中间，系统自动用微光提示你占领中心位。","gameId":"tictactoe"},{"game":"五子棋","title":"危险预警","desc":"当 Char 即将形成“活三”或“冲四”时，棋盘自动用红圈标出最佳防守点（每局自动触发2次）。","gameId":"gomoku"},{"game":"五子棋","title":"防手滑","desc":"每次落子前如果点到了明显会输的空位，自动弹出一次“确认落子”弹窗防误触。","gameId":"gomoku"},{"game":"电子围地盘","title":"防送分提示","desc":"如果你即将画出的线会直接让 Char 围成一个格子，该线段自动变红预警。","gameId":"territory"},{"game":"抽鬼牌","title":"微表情捕捉","desc":"当你的手指停留在 Char 手里的“鬼牌”上时，牌面会极轻微地抖动一下（每局仅生效1次）。","gameId":"oldmaid"},{"game":"抽鬼牌","title":"顺手牵羊","desc":"如果开局鬼牌在你手里，Char 第一回合抽走你手里鬼牌的概率微调提升15%。","gameId":"oldmaid"},{"game":"翻转棋","title":"角落预警","desc":"当棋盘四个角落出现可落子位置时，该角落自动闪烁金光提示。","gameId":"reversi"},{"game":"翻转棋","title":"开局优势","desc":"开局标准4子布局外，自动在棋盘上额外多放1颗你的棋子。","gameId":"reversi"},{"game":"数字炸弹","title":"幸运开局","desc":"前3轮你的猜测绝对不会踩中炸弹（若踩中，系统后台自动将炸弹数字偏移±1）。","gameId":"bombnumber"},{"game":"立体四子棋","title":"防漏看预警","desc":"当 Char 在垂直或斜向形成3子连珠时，该柱子顶部自动泛红提醒。","gameId":"connect4d"},{"game":"立体四子棋","title":"开局占柱","desc":"开局自动在正中心柱子的最底层放入1颗你的棋子。","gameId":"connect4d"},{"game":"跳棋","title":"先发制人","desc":"开局自动将你最前沿的一颗棋子向前免费推进1格。","gameId":"draughts"},{"game":"跳棋","title":"收尾加速","desc":"当你只剩最后2颗棋子未进大本营时，这2颗棋子每回合可以额外多走1步。","gameId":"draughts"},{"game":"21点","title":"开局好牌","desc":"开局发给你的前两张牌，总点数在18~20之间的概率微调提升10%。","gameId":"blackjack"},{"game":"21点","title":"防爆护盾","desc":"每局自动触发1次“削点”——如果你要牌后刚好爆成22点，最后一张牌的点数自动-1变成21点。","gameId":"blackjack"}]);

const count = value => Math.max(0, Math.floor(Number(value)||0));
export function makePropReceipt(store, title, at = Date.now()) {
  store.propSerial = count(store.propSerial) + 1;
  return { uid:'prop-'+store.propSerial, title, at:Number(at)||Date.now() };
}
export function normalizePropQueue(store) {
  const counts=store.props||{}, budget={...counts}, queue=[];
  const known=new Set(GAME_PROP_DEFINITIONS.map(p=>p.title));
  const receipts=Array.isArray(store.propQueue)?store.propQueue:[];
  const uids=new Set();
  for(const old of receipts){
    if(!old||!known.has(old.title)||count(budget[old.title])<1||uids.has(old.uid))continue;
    const entry=old.uid?{...old}:makePropReceipt(store,old.title,old.at);
    queue.push(entry);uids.add(entry.uid);budget[old.title]=count(budget[old.title])-1;
  }
  // Legacy versions kept counts and only the last 120 acquisition records.
  // Recover every order that still exists, then retain unmatched inventory.
  if(store.propQueueVersion!==1){
    const logs=(Array.isArray(store.logs)?store.logs:[]).filter(x=>x.type==='prop');
    const needed={...budget}, recent=[];
    for(let i=logs.length-1;i>=0;i--){
      const title=logs[i].display||logs[i].label;
      if(known.has(title)&&count(needed[title])>0){recent.unshift({title,at:logs[i].at});needed[title]--;}
    }
    for(const entry of recent){queue.push(makePropReceipt(store,entry.title,entry.at));budget[entry.title]=count(budget[entry.title])-1;}
  }
  for(const def of GAME_PROP_DEFINITIONS){
    for(let n=count(budget[def.title]);n>0;n--)queue.push(makePropReceipt(store,def.title));
  }
  store.propQueue=queue;store.propQueueVersion=1;
  return queue;
}
export function grantGameProp(store,title,at=Date.now()){
  if(!GAME_PROP_DEFINITIONS.some(d=>d.title===title))throw Error('未知道具：'+title);
  normalizePropQueue(store);
  store.props||={};store.props[title]=count(store.props[title])+1;
  const entry=makePropReceipt(store,title,at);store.propQueue.push(entry);return entry;
}
export function nextGameProp(store,game){
  const defByTitle=new Map(GAME_PROP_DEFINITIONS.map(d=>[d.title,d]));
  const entry=normalizePropQueue(store).find(e=>defByTitle.get(e.title)?.gameId===game);
  return entry?{...defByTitle.get(entry.title),...entry}:null;
}
export function consumeGameProp(store,uid){
  normalizePropQueue(store);
  const index=store.propQueue.findIndex(e=>e.uid===uid);
  if(index<0)return null;
  const entry=store.propQueue[index];
  if(count(store.props?.[entry.title])<1)return null;
  store.props[entry.title]=count(store.props[entry.title])-1;
  store.propQueue.splice(index,1);return entry;
}
export function sellGameProp(store,title){
  normalizePropQueue(store);
  const sold=count(store.props?.[title]);
  store.props[title]=0;store.propQueue=store.propQueue.filter(e=>e.title!==title);
  store.coins=count(store.coins)+sold;return sold;
}
export function gridThreatCells(board,size,side,needed=3){
  const out=new Set(),directions=[[1,0],[0,1],[1,1],[1,-1]];
  for(let i=0;i<board.length;i++){
    if(board[i])continue;
    const x=i%size,y=Math.floor(i/size);
    for(const [dx,dy] of directions){
      let length=1;
      for(const sign of [-1,1]){
        let px=x+dx*sign,py=y+dy*sign;
        while(px>=0&&px<size&&py>=0&&py<size&&board[py*size+px]===side){length++;px+=dx*sign;py+=dy*sign;}
      }
      if(length>=needed+1)out.add(i);
    }
  }
  return [...out];
}
export function clearLeastFilledLine(board,size){
  const lines=[];
  for(let y=0;y<size;y++)lines.push(Array.from({length:size},(_,x)=>y*size+x));
  for(let x=0;x<size;x++)lines.push(Array.from({length:size},(_,y)=>y*size+x));
  const nested=Array.isArray(board[0]);
  const value=index=>nested?board[Math.floor(index/size)][index%size]:board[index];
  const line=lines.map(indices=>({indices,n:indices.filter(index=>value(index)).length})).filter(x=>x.n>0).sort((a,b)=>a.n-b.n)[0];
  if(!line)return null;
  line.indices.forEach(index=>{
    if(nested)board[Math.floor(index/size)][index%size]=null;
    else board[index]=0;
  });
  return line.indices;
}
export function shiftedBomb(bomb,low,high,random=Math.random){
  const candidates=[bomb-1,bomb+1].filter(n=>n>=low&&n<=high);
  return candidates.length?candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))]:bomb;
}



function propBehaviorKind(def){
  const t=def.title,d=def.desc;
  if(/提示|预警|高亮|微光|预览|透视|偷瞄|颜色|发呆|捕捉|闪烁|排雷/.test(t+d))return 'hint';
  if(/防|护盾|救星|安全帽|护体|回退|死里逃生|防爆|保底/.test(t))return 'protect';
  if(/开局|起飞|先手|地基|归位|占柱|优势|好牌|大果|清理|空位|翻牌/.test(t))return 'start';
  if(/额外|免费|加速|沙漏|特权|折扣|偏爱|磁场|引力|顺风|尾流|收尾/.test(t))return 'bonus';
  if(/颜色|彩球|彩虹|单星|自动清行|消除/.test(t))return 'transform';
  return 'passive';
}
export const GAME_PROP_BEHAVIORS=Object.freeze(Object.fromEntries(GAME_PROP_DEFINITIONS.map(def=>[def.title,Object.freeze({gameId:def.gameId,kind:propBehaviorKind(def),description:def.desc})])));
