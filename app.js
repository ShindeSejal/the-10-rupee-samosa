'use strict';
const $=id=>document.getElementById(id);
const pick=a=>a[Math.floor(Math.random()*a.length)];
const judges={
 savage:{name:'Judge Savage',intro:['The audacity is frankly impressive.','I have seen better behaviour from a malfunctioning toaster.','This court has suffered enough.'],defence:['My client pleads temporary common-sense failure.','My client was simply operating on airplane mode.','Your Honour, in my client’s defence, there is no defence.'],extra:['and deliver a theatrical apology with a PowerPoint presentation','and surrender all rights to saying “calm down” for a week']},
 aunty:{name:'Judge Desi Aunty',intro:['Beta, is this what we taught you? What will the neighbours say?','Arre wah! Such talent for creating unnecessary drama.','Phone chalane ke time toh sab yaad rehta hai!'],defence:['Auntie, it was an honest mistake. Please don’t tell my mummy.','My client claims this is a misunderstanding, just like their exam results.','Your Honour, mummy said sharing is caring.'],extra:['and make chai for everyone while listening to a full family lecture','and send a respectful apology with folded-hands emoji']},
 bollywood:{name:'Judge Filmy',intro:['Picture abhi baaki hai, mere dost!','This betrayal deserves a three-hour movie and an interval.','Cue the dramatic music. Justice will have its close-up.'],defence:['Your Honour, my client was following their heart. Unfortunately, the script was terrible.','My client is innocent until the background music says otherwise.','It was not a crime, it was a plot twist!'],extra:['and recreate the entire incident as a dramatic movie scene','and sing their apology from a safe, imaginary mountaintop']},
 sarcastic:{name:'Judge Sarcasm',intro:['Wow. Truly an unprecedented tragedy.','I’m sure the nation will recover from this devastating event. Eventually.','Oh dear. Shall we alert the international community?'],defence:['My client would like to blame Mercury retrograde.','My client insists the universe was being unfair to them specifically.','Your Honour, they had a very busy schedule of doing absolutely nothing.'],extra:['and accept a lifetime achievement award for unnecessary nonsense','and write a sincere review of their own decision-making skills']}
};
const categories=[
 {re:/pizza|fries|momo|snack|food|eat|ate|maggi|chocolate|biscuit|burger|coffee|chai/i,reason:'Stealing snacks is a direct violation of the Sacred Fridge Treaty.',sentences:['Replace the stolen snacks AND provide a bonus snack as emotional damages.','Serve the complainant a victory plate of fries, with the sauce of their choice.','Cook or buy the complainant their favourite snack. No stealing bites.']},
 {re:/ghost|read|reply|text|message|seen|ignore|call/i,reason:'The court recognises the emotional paperwork of waiting for a reply.',sentences:['Reply to the complainant using at least one complete sentence and an apology emoji.','Issue a handwritten apology explaining where the missing reply went.','Be on imaginary customer-support duty for the friendship for 24 hours.']},
 {re:/late|wait|minute|ready|hour|time/i,reason:'The accused appears to be using an entirely different time zone from the rest of humanity.',sentences:['Arrive ten minutes early next time and provide a welcome snack.','Write an apology titled “Five Minutes: A Work of Fiction”.','Set three reminders and publicly acknowledge that five minutes is not forty-five.']},
 {re:/clothes|shirt|dress|borrow|hoodie|steal/i,reason:'The court has reviewed the international treaty of “ask before borrowing”.',sentences:['Return the borrowed item and declare the complainant Supreme Owner of the Wardrobe.','Provide a full written apology and a compliment on the complainant’s excellent taste.']},
 {re:/spoil|movie|series|episode|ending/i,reason:'The right to enjoy a plot twist in peace is a fundamental principle of friendship.',sentences:['Provide popcorn for the next movie night and refrain from spoilers.','Wear the imaginary badge of Shameful Spoiler until forgiven.']}
];
const generic={reason:'The court has reviewed absolutely no credible law, but the vibes are indisputable.',sentences:['Provide one sincere apology and one snack of the complainant’s choice.','Prepare an official apology in the style of a royal proclamation.','Attend a voluntary course in basic common sense, taught by a houseplant.','Give the complainant bragging rights for the next 48 hours.']};
let selected='savage',sound=true,active=null,url=null,toastTimer;
let history=[];try{history=JSON.parse(localStorage.getItem('useless-court-cases')||'[]');if(!Array.isArray(history))history=[]}catch{}
function saveHistory(){try{localStorage.setItem('useless-court-cases',JSON.stringify(history))}catch{}$('count').textContent=history.length}
saveHistory();
function toast(t){$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2600)}
document.querySelectorAll('[data-judge]').forEach(b=>b.addEventListener('click',()=>{selected=b.dataset.judge;document.querySelectorAll('[data-judge]').forEach(x=>{x.classList.toggle('chosen',x===b);x.setAttribute('aria-pressed',String(x===b))})}));
document.querySelectorAll('[data-crime]').forEach(b=>b.addEventListener('click',()=>{$('crime').value=b.dataset.crime;$('crime').focus()}));
$('soundBtn').addEventListener('click',()=>{sound=!sound;$('soundBtn').textContent=sound?'♫ Sound on':'♫ Sound off';$('soundBtn').setAttribute('aria-pressed',String(sound));if(!sound&&'speechSynthesis' in window)speechSynthesis.cancel();if(sound)speak('Order, order! Court is in session.')});
function speak(s){if(!sound)return;if('speechSynthesis' in window){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s);u.rate=.88;u.pitch=.88;speechSynthesis.speak(u)}}
$('evidence').addEventListener('change',()=>{const f=$('evidence').files[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Please choose an image.');$('evidence').value='';return}if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(f);$('evidenceImage').src=url;$('evidencePreview').hidden=false});
$('removeEvidence').addEventListener('click',()=>{if(url)URL.revokeObjectURL(url);url=null;$('evidence').value='';$('evidenceImage').removeAttribute('src');$('evidencePreview').hidden=true});
function add(parent,tag,txt,cls){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;parent.append(e);return e}
function section(parent,label,txt,cls=''){const e=add(parent,'div',undefined,'section '+cls);add(e,'strong',label);add(e,'p',txt);return e}
function createCase(accused,crime){const j=judges[selected],cat=categories.find(x=>x.re.test(crime))||generic;return {id:Date.now().toString(36).toUpperCase(),accused,crime,judge:selected,defence:pick(j.defence),judgment:pick(j.intro)+' '+cat.reason,sentence:pick(cat.sentences),evidence:!!url,appealed:false,date:new Date().toLocaleDateString()}}
$('caseForm').addEventListener('submit',e=>{e.preventDefault();const a=$('accused').value.trim(),c=$('crime').value.trim();if(!a||!c){toast('The court requires a name and a crime.');return}active=createCase(a,c);history.unshift(active);history=history.slice(0,50);saveHistory();startTrial(active)});
function render(c){const p=$('result');p.replaceChildren();const wrap=add(p,'div',undefined,'judgment'),r=add(wrap,'div',undefined,'ruling');add(r,'div',c.appealed?'APPEAL DENIED':'THE COURT HAS RULED','eyebrow');add(r,'div','GUILTY!','stamp');add(r,'h3',c.accused+' vs. Common Sense');add(r,'small',judges[c.judge].name+' · Case '+c.id);
section(wrap,'THE ALLEGATION',c.crime);if(c.evidence)section(wrap,'EVIDENCE','Exhibit A submitted. The court accepts it for dramatic purposes only.');
section(wrap,'DEFENCE COUNSEL','“'+c.defence+'”');section(wrap,'THE JUDGE SPEAKS',c.judgment);section(wrap,'THE SENTENCE',c.sentence,'sentence');
const actions=add(wrap,'div',undefined,'actions');const copy=add(actions,'button','⎘ Copy verdict','secondary');copy.type='button';copy.onclick=()=>copyVerdict(c);const download=add(actions,'button','↓ Certificate','secondary');download.type='button';download.onclick=()=>certificate(c);const appeal=add(actions,'button',c.appealed?'Appeal denied — case closed':'⚖ Appeal the verdict (risky)','secondary appeal');appeal.type='button';appeal.disabled=c.appealed;const escape=add(actions,'button','🏃 Escape the courtroom!','primary-trial appeal');escape.type='button';escape.onclick=()=>window.startCourtEscape?.();const replay=add(actions,'button','▶ Replay courtroom','secondary appeal');replay.type='button';replay.onclick=()=>startTrial(c,c.appealed);appeal.onclick=()=>{c.appealed=true;c.judgment='Appeal denied! The court finds your confidence deeply concerning. '+c.judgment;c.sentence=c.sentence.replace(/[.]$/,'')+' '+pick(judges[c.judge].extra)+'.';saveHistory();startTrial(c,true)};
}
function verdictText(c){return '⚖ THE USELESS COURT\nCASE '+c.id+'\nAccused: '+c.accused+'\nCrime: '+c.crime+'\nVERDICT: GUILTY!\n'+judges[c.judge].name+': '+c.judgment+'\nSentence: '+c.sentence+'\n100% drama. 0% legal authority.'}
async function copyVerdict(c){try{await navigator.clipboard.writeText(verdictText(c));toast('Verdict copied. Spread the nonsense!')}catch{const t=document.createElement('textarea');t.value=verdictText(c);document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();toast(ok?'Verdict copied!':'Copy unavailable. Download the certificate instead.')}}
function certificate(c){const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;const x=canvas.getContext('2d');x.fillStyle='#f2e5cd';x.fillRect(0,0,1080,1350);x.strokeStyle='#a67b42';x.lineWidth=14;x.strokeRect(30,30,1020,1290);x.lineWidth=2;x.strokeRect(48,48,984,1254);x.fillStyle='#533b24';x.textAlign='center';x.font='65px Georgia';x.fillText('⚖',540,130);x.font='bold 40px Georgia';x.fillText('THE USELESS COURT',540,194);x.font='24px Arial';x.fillText('OFFICIAL CERTIFICATE OF NONSENSE',540,240);x.fillStyle='#a33131';x.font='bold 83px Georgia';x.fillText('GUILTY!',540,352);x.fillStyle='#533b24';let y=410;function wrap(s,max=860,size=32,weight='normal'){x.font=weight+' '+size+'px Arial';const words=s.split(/\s+/);let line='';for(const word of words){for(const part of word.match(/.{1,26}/gu)||[]){const candidate=line?line+' '+part:part;if(x.measureText(candidate).width>max&&line){x.fillText(line,540,y);y+=size*1.28;line=part}else line=candidate}}if(line){x.fillText(line,540,y);y+=size*1.28}}
wrap('THE ACCUSED',860,22,'bold');wrap(c.accused,860,40,'bold');y+=18;wrap('THE CRIME',860,22,'bold');wrap(c.crime,860,30);y+=24;wrap('THE SENTENCE',860,22,'bold');wrap(c.sentence,860,30);y+=25;wrap(judges[c.judge].name+' · Case '+c.id,860,24);x.fillStyle='#8e6d42';x.font='23px Georgia';x.fillText('100% drama. 0% legal authority.',540,1240);const a=document.createElement('a');a.download='useless-court-'+c.id+'.png';a.href=canvas.toDataURL('image/png');a.click();toast('Certificate downloaded!')}
$('historyBtn').addEventListener('click',()=>{const p=$('archiveList');p.replaceChildren();if(!history.length)add(p,'p','No petty crimes on record. Yet.');for(const c of history){const item=add(p,'div',undefined,'archive-item');add(item,'strong',c.accused+' — GUILTY');add(item,'p',c.crime);add(item,'p',c.date+' · '+judges[c.judge]?.name);const b=add(item,'button','Open verdict','secondary');b.onclick=()=>{active=c;render(c);$('archive').close();$('result').scrollIntoView({behavior:'smooth'})};}$('clearArchive').disabled=!history.length;$('archive').showModal()});
$('closeArchive').onclick=()=>$('archive').close();$('clearArchive').onclick=()=>{history=[];saveHistory();$('archiveList').replaceChildren();add($('archiveList'),'p','The archive has been wiped clean.');$('clearArchive').disabled=true};

/* Courtroom theatre: a full mini-play, with original dialogue and browser audio. */
let scene=[],sceneIndex=0,sceneCase=null,playing=false,paused=false,lineToken=0,advanceTimer=null,watchdogTimer=null,audioCtx=null,recordedAudio=null;
let voices=[];function loadVoices(){if('speechSynthesis' in window)voices=speechSynthesis.getVoices().filter(v=>/^en/i.test(v.lang))}
loadVoices();if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',loadVoices);
const roleNames={judge:'JUDGE',prosecutor:'PROSECUTOR',defence:'DEFENCE LAWYER',defendant:'THE ACCUSED'};
const voiceSettings={judge:{pitch:.70,rate:.89,voice:0},prosecutor:{pitch:1.12,rate:1.08,voice:1},defence:{pitch:.90,rate:1.01,voice:2},defendant:{pitch:1.35,rate:1.12,voice:3}};
function line(role,text,act='TESTIMONY',reaction='',effect=''){return{role,text,act,reaction,effect}}
function scriptFor(c,appeal){
  const j=judges[c.judge];
  if(appeal)return [
    line('judge','Order! We are back in court because someone apparently did not learn their lesson.','THE APPEAL','ORDER!','gavel'),
    line('defendant','Your Honour, I would like to appeal this outrageous sentence!','THE APPEAL'),
    line('defence','My client has reviewed the punishment and finds it deeply inconvenient.','THE APPEAL'),
    line('prosecutor','Objection! Inconvenience is literally the point!','OBJECTION!','OBJECTION!','gasp'),
    line('judge','Appeal denied! '+c.sentence,'FINAL RULING','APPEAL DENIED','gavel'),
    line('defendant','I should have just apologised.','CASE CLOSED','CASE CLOSED')
  ];
  const cat=categories.find(x=>x.re.test(c.crime));
  const testimony=cat===categories[0]?'I was just checking the quality. Quality control is a full-time responsibility.':cat===categories[1]?'I was going to reply! My brain said tomorrow. Tomorrow said maybe.':cat===categories[2]?'Five minutes is more of a feeling than a measurement.':cat===categories[3]?'I thought possession was nine-tenths of the wardrobe.':cat===categories[4]?'I was trying to enhance the viewing experience.':'I object to this entire situation. I was simply living my life!';
  const verdictIntro=c.judge==='aunty'?'Bas! Enough. First apologise, then make yourself useful.':c.judge==='bollywood'?'Ladies and gentlemen, the climax is here. I declare the accused guilty!':c.judge==='sarcastic'?'A stunning legal breakthrough. The accused is guilty. What a surprise.':'The verdict is guilty! The audacity has been entered into the official record.';
  const first=line('judge','Order! Order in the court! The case of '+c.accused+' versus common sense is now in session.','COURT OPENS','ORDER!','gavel');
  const list=[first,line('prosecutor','Your Honour, the accused has committed a shocking crime: '+c.crime.replace(/[.!?]+$/,'')+'. We demand justice!','PROSECUTION'),line('defendant',testimony,'THE ACCUSED RESPONDS'),line('defence',c.defence,'THE DEFENCE'),line('prosecutor','Objection! That excuse should be a crime all by itself.','OBJECTION!','OBJECTION!','gasp'),line('judge',c.judgment,'THE JUDGE SPEAKS')];
  if(c.evidence)list.splice(4,0,line('prosecutor','Your Honour, I present Exhibit A! Extremely dramatic evidence. The court gasps!','EVIDENCE','EXHIBIT A','gasp'));
  list.push(line('defendant','Wait. Can we settle this over snacks?','FINAL PLEA'),line('judge',verdictIntro+' '+c.sentence,'THE VERDICT','GUILTY!','gavel'),line('defendant','This is the worst day in the history of my friendship.','CASE CLOSED','CASE CLOSED'));
  return list;
}
function soundFX(which){
  if(!sound)return;
  try{
    const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;
    if(!audioCtx)audioCtx=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
    const now=audioCtx.currentTime;
    function tone(freq,delay,duration,volume,type='sine'){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,now+delay);o.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.65),now+delay+duration);g.gain.setValueAtTime(.001,now+delay);g.gain.exponentialRampToValueAtTime(volume,now+delay+.013);g.gain.exponentialRampToValueAtTime(.001,now+delay+duration);o.connect(g);g.connect(audioCtx.destination);o.start(now+delay);o.stop(now+delay+duration+.02)}
    if(which==='gavel'){tone(160,0,.15,.22,'triangle');tone(90,0,.18,.14,'sine');tone(160,.24,.15,.18,'triangle');tone(90,.24,.18,.1)}
    if(which==='gasp'){tone(520,0,.2,.055,'triangle');tone(660,.07,.22,.045,'triangle');tone(350,.17,.25,.035)}
  }catch{}
}
function updateSoundControls(){ $('trialSound').textContent=sound?'♫ Sound on':'♫ Sound off';$('soundBtn').textContent=sound?'♫ Sound on':'♫ Sound off';$('soundBtn').setAttribute('aria-pressed',String(sound));}
function stopLine(){lineToken++;clearTimeout(advanceTimer);clearTimeout(watchdogTimer);if('speechSynthesis' in window)speechSynthesis.cancel();if(recordedAudio){recordedAudio.pause();recordedAudio=null}}
function startTrial(c,appeal=false){
  window.pauseCourtEscape?.();stopLine();sceneCase=c;scene=scriptFor(c,appeal);sceneIndex=0;playing=true;paused=false;
  $('trial').classList.remove('paused');$('pauseTrial').textContent='Ⅱ Pause';$('stageJudge').textContent=judges[c.judge].name.toUpperCase();$('stageAccused').textContent=c.accused.toUpperCase();updateSoundControls();
  if(!$('trial').open)$('trial').showModal();
  showLine();
}
function showLine(){
  if(!playing||paused)return;
  if(sceneIndex>=scene.length){finishTrial();return}
  stopLine();const token=lineToken,l=scene[sceneIndex],stage=$('courtStage');
  document.querySelectorAll('.actor').forEach(x=>x.classList.toggle('speaking',x.dataset.role===l.role));
  stage.classList.remove('gavel-hit','gasp');$('reaction').classList.remove('show');void stage.offsetWidth;
  if(l.effect)stage.classList.add(l.effect==='gavel'?'gavel-hit':'gasp');if(l.reaction){$('reaction').textContent=l.reaction;$('reaction').classList.add('show')}
  $('sceneTag').textContent=l.act;$('speakerName').textContent=l.role==='judge'?judges[sceneCase.judge].name.toUpperCase():l.role==='defendant'?sceneCase.accused.toUpperCase():roleNames[l.role];$('dialogueText').textContent=l.text;$('trialStep').textContent=(sceneIndex+1)+' / '+scene.length;$('trialProgress').style.setProperty('--progress',((sceneIndex+1)/scene.length*100)+'%');soundFX(l.effect);
  const estimated=Math.max(2400,Math.min(18000,l.text.split(/\s+/).length*390+600));
  const go=()=>{if(token!==lineToken||!playing||paused)return;clearTimeout(advanceTimer);clearTimeout(watchdogTimer);sceneIndex++;showLine()};
  if(sound){
    const fallback=()=>{if(token!==lineToken||paused||!playing)return;clearTimeout(watchdogTimer);clearTimeout(advanceTimer);if('speechSynthesis' in window)speechSynthesis.cancel();playRecorded(l,token,go,estimated)};
    if('speechSynthesis' in window&&voices.length){
      try{
        const u=new SpeechSynthesisUtterance(l.text),config=voiceSettings[l.role];u.lang='en-IN';u.pitch=config.pitch;u.rate=config.rate;
        if(l.role==='judge'&&sceneCase.judge==='aunty'){u.pitch=1.22;u.rate=1.04}else if(l.role==='judge'&&sceneCase.judge==='bollywood'){u.pitch=.98;u.rate=.84}
        const preferred=voices.filter(v=>v.lang==='en-IN');const pool=preferred.length>=4?preferred:voices;if(pool.length)u.voice=pool[config.voice%pool.length];
        let started=false,fellBack=false;
        const useBackup=()=>{if(fellBack||token!==lineToken)return;fellBack=true;u.onend=null;u.onerror=null;u.onstart=null;fallback()};
        u.onstart=()=>{started=true;clearTimeout(watchdogTimer);watchdogTimer=setTimeout(go,Math.max(estimated*2,11000))};
        u.onend=()=>{if(token===lineToken&&!fellBack){clearTimeout(watchdogTimer);advanceTimer=setTimeout(go,650)}};
        u.onerror=useBackup;watchdogTimer=setTimeout(()=>{if(!started)useBackup()},1400);
        speechSynthesis.speak(u);return
      }catch{}
    }
    fallback();return;
  }
  advanceTimer=setTimeout(go,estimated);
}
function playRecorded(l,token,done,estimated){
  const bank=typeof voiceBank==='object'?voiceBank[l.role]:null;if(!bank){advanceTimer=setTimeout(done,estimated);return}
  let files=[];if(bank[l.text])files=[bank[l.text]];
  else if(l.act==='COURT OPENS')files=[bank['Order! Order in the court! The case against common sense is now in session.']];
  else if(l.act==='PROSECUTION')files=[bank['Your Honour, the accused has committed a shocking crime. The evidence is right before you. We demand justice!']];
  else{
    const normalized=l.text.replace(/[.!?]/g,'').toLowerCase();
    files=Object.keys(bank).map(phrase=>({phrase,index:normalized.indexOf(phrase.replace(/[.!?]/g,'').toLowerCase())})).filter(x=>x.index>=0).sort((a,b)=>a.index-b.index).map(x=>bank[x.phrase]);
    if(!files.length&&l.role==='judge')files=[bank['The court has spoken. Please read the sentence.']];
  }
  files=files.filter(Boolean);let n=0;
  const play=()=>{if(token!==lineToken||!playing||paused)return;clearTimeout(watchdogTimer);if(n>=files.length){advanceTimer=setTimeout(done,700);return}
    try{recordedAudio=new Audio(audioAssets[files[n]] || files[n]);n++;recordedAudio.preload='auto';
      if(l.role==='judge'&&sceneCase.judge==='aunty')recordedAudio.playbackRate=1.11;
      else if(l.role==='judge'&&sceneCase.judge==='bollywood')recordedAudio.playbackRate=.88;
      const fail=()=>{if(token!==lineToken)return;clearTimeout(watchdogTimer);advanceTimer=setTimeout(done,estimated)};
      recordedAudio.onended=play;recordedAudio.onerror=fail;watchdogTimer=setTimeout(()=>{if(token===lineToken){recordedAudio?.pause();play()}},22000);
      const p=recordedAudio.play();if(p)p.catch(fail);
    }catch{advanceTimer=setTimeout(done,estimated)}
  };
  if(!files.length)advanceTimer=setTimeout(done,estimated);else play();
}

function finishTrial(){
  if(!playing)return;playing=false;paused=false;stopLine();document.querySelectorAll('.actor').forEach(x=>x.classList.remove('speaking'));if($('trial').open)$('trial').close();render(sceneCase);$('result').scrollIntoView({behavior:'smooth',block:'start'});
}
$('pauseTrial').onclick=()=>{if(!playing)return;paused=!paused;$('trial').classList.toggle('paused',paused);$('pauseTrial').textContent=paused?'▶ Resume':'Ⅱ Pause';if(paused)stopLine();else showLine()};
$('nextLine').onclick=()=>{if(!playing)return;stopLine();sceneIndex++;paused=false;$('trial').classList.remove('paused');$('pauseTrial').textContent='Ⅱ Pause';showLine()};
$('trialSound').onclick=()=>{sound=!sound;updateSoundControls();stopLine();if(!paused)showLine()};
$('skipTrial').onclick=finishTrial;$('exitTrial').onclick=finishTrial;$('trial').addEventListener('cancel',e=>{e.preventDefault();finishTrial()});
