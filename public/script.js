// ===== 로그인 & 회원가입 =====
const authMsg = document.getElementById("authMsg");
const loginBtn = document.getElementById("loginBtn");
const registerBtn = document.getElementById("registerBtn");
const gameContainer = document.getElementById("gameContainer");

let currentUser = "";

loginBtn.addEventListener("click", async () => {
  const name = document.getElementById("name").value.trim();
  const pw = document.getElementById("pw").value.trim();
  if(!name || !pw) return authMsg.textContent = "아이디와 비밀번호를 입력하세요.";

  const res = await fetch("/login", {
    method:"POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({name, pw})
  });

  if(res.ok){
    authMsg.textContent = "로그인 성공!";
    currentUser = name;
    document.getElementById("auth").style.display = "none";
    gameContainer.style.display = "block";
  } else {
    authMsg.textContent = "로그인 실패. 아이디 또는 비밀번호를 확인하세요.";
  }
});

registerBtn.addEventListener("click", async () => {
  const name = document.getElementById("name").value.trim();
  const pw = document.getElementById("pw").value.trim();
  if(!name || !pw) return authMsg.textContent = "아이디와 비밀번호를 입력하세요.";

  const res = await fetch("/register", {
    method:"POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify({name, pw})
  });
  const msg = await res.text();
  authMsg.textContent = msg;
});

// ===== 게임 =====
let songs = [];
let currentQ = 0;
let score = 0;
let currentCategory = "";

const catBtns = document.querySelectorAll(".catBtn");
const audio = document.getElementById("audio");
const qNum = document.getElementById("qNum");
const scoreSpan = document.getElementById("score");
const optionsDiv = document.getElementById("options");
const feedback = document.getElementById("feedback");
const nextBtn = document.getElementById("nextBtn");
const gameDiv = document.getElementById("game");
const resultDiv = document.getElementById("result");
const finalScore = document.getElementById("finalScore");

function shuffle(arr){ return arr.sort(() => Math.random()-0.5); }

catBtns.forEach(btn=>{
  btn.addEventListener("click", async ()=>{
    currentCategory = btn.dataset.category;
    const country = btn.dataset.country;

    const termMap = {
      k_pop: "kpop korean pop",
      j_pop: "jpop japanese pop",
      hip_pop: "hiphop rap",
      pop: "pop music"
    };
    const term = termMap[currentCategory] || currentCategory;

    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=${country}&entity=song&limit=50`;

    try{
      const res = await fetch(url);
      const data = await res.json();
      songs = shuffle(data.results.filter(s=>s.previewUrl && s.trackName));

      if(songs.length<4) return alert("노래가 충분하지 않습니다.");

      currentQ = 0;
      score = 0;
      resultDiv.style.display = "none";
      gameDiv.style.display = "block";
      document.getElementById("category").style.display = "none";
      loadQuestion();
    }catch{
      alert("노래 데이터를 불러오는 중 오류가 발생했습니다.");
    }
  });
});

function loadQuestion(){
  if(currentQ>=10) return endGame();
  feedback.textContent = "";
  nextBtn.style.display="none";
  qNum.textContent = currentQ+1;
  scoreSpan.textContent = score;

  const q = songs[currentQ];
  audio.src = q.previewUrl;
  audio.currentTime = 0;
  audio.play(); // 재생바 자유 재생

  const wrong = shuffle(songs.filter(s=>s.trackId!==q.trackId)).slice(0,3);
  const choices = shuffle([q,...wrong]);

  optionsDiv.innerHTML = "";
  choices.forEach(c=>{
    const btn = document.createElement("button");
    btn.textContent = `${c.trackName} - ${c.artistName}`;
    btn.onclick = ()=>checkAnswer(btn,c.trackName===q.trackName);
    optionsDiv.appendChild(btn);
  });
}

function checkAnswer(btn, correct){
  document.querySelectorAll("#options button").forEach(b=>b.disabled=true);
  feedback.textContent = correct?"정답입니다!":"오답입니다!";
  feedback.style.color = correct?"green":"red";
  if(correct) score+=100;
  scoreSpan.textContent = score;
  nextBtn.style.display="block";
}

nextBtn.addEventListener("click", ()=>{
  currentQ++;
  loadQuestion();
});

function endGame(){
  gameDiv.style.display="none";
  resultDiv.style.display="block";
  finalScore.textContent = score;

  fetch("/save-score",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({name:currentUser, category:currentCategory, score})
  });
}

// 랭킹 보기
document.getElementById("viewRank").addEventListener("click", async ()=>{
  const res = await fetch("/ranking");
  const ranks = await res.json();
  const rankList = document.getElementById("rankList");
  rankList.innerHTML = "";
  ranks.forEach(r=>{
    const li = document.createElement("li");
    li.textContent = `${r.name} - ${r.total}점`;
    rankList.appendChild(li);
  });
  resultDiv.style.display="none";
  document.getElementById("ranking").style.display="block";
});

document.getElementById("backToMenu").addEventListener("click", ()=>{
  document.getElementById("ranking").style.display="none";
  document.getElementById("category").style.display="block";
});
  