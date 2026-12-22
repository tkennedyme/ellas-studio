/* design preview: made-up writing, kept apart from the real studios */
ES.ready.then(async()=>{if((await ES.list('projects')).length)return;
 await ES.saveSettings({name:'Ella',cats:[{id:'c1',name:'Fantasy'},{id:'c2',name:'Mystery'},{id:'c3',name:'School'}]});
 const d={},t=new Date();for(let i=0;i<50;i++){const x=new Date(t);x.setDate(t.getDate()-i);if(i%4)d[ES.today(x)]=200+(i*37)%500}await ES.put('stats','days',{d});
 for(const [title,emoji,colour,cat,n,status] of [['The Lantern Keeper','🏮','teal','c1',4],['Whisper Hollow','🌲','green','c2',3],['Salt and Starlight','⭐','plum','c1',2],['The Clockmaker’s Daughter','⚙️','ochre','c2',5],['Book report','📘','navy','c3',1,'finished'],['Ember Road','🔥','crimson',null,2,'resting']]){
  const id=await ES.newProject({title,emoji,colour,chapters:Array.from({length:n},(_,i)=>({title:'Chapter '+(i+1),html:'<p>'+'The lantern flickered as Mara climbed the stairs, and the wind pressed its ear to the door. '.repeat(18+i*9)+'</p>'}))});
  const {id:_,...r}=await ES.get('projects',id);r.cat=cat;if(status)r.status=status;await ES.put('projects',id,r)}
 const now=new Date().toISOString();
 for(const [a,b] of [['A girl who can hear lighthouses','What if every lighthouse had a voice, and only she could hear them arguing?'],['Villain idea','The clockmaker isn’t evil. He’s trying to stop time so his daughter never grows up.'],['Name list','Mara, Tobin, Wren, Isolde, Pim']])await ES.put('notes',ES.id(),{kind:'idea',title:a,html:'<p>'+b+'</p>',updated:now,tag:null});
 for(let i=0;i<4;i++){const x=new Date();x.setDate(x.getDate()-i*2);await ES.put('notes',ES.id(),{kind:'journal',title:['Snow day','Wrote 800 words!','Field trip','Stuck on chapter 3'][i],html:'<p>Today I wrote in the library before school. It was quiet and the heater made a ticking sound.</p>',date:ES.today(x),updated:now})}
 await ES.badges.check();await ES.badges.markSeen();location.reload()});
