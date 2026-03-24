const express = require("express");
const app = express();
const cors = require("cors");

app.use(cors());
app.use(express.json());

const ADMIN_KEY = "12345";

// 📦 DATA
let users = [];
let bets = [];
let history = [];
let lastResults = {};
let deposits = [];
let withdraws = [];

let currentTime = 30;
let currentNumber = 0;
let currentResult = "green";
let adminResult = null;

// 🔐 ADMIN CHECK
function checkAdmin(req,res,next){
  if(req.headers["admin-key"] === ADMIN_KEY){
    next();
  } else {
    res.status(403).json({message:"Unauthorized"});
  }
}

// ⏱️ GAME LOOP
setInterval(() => {
  currentTime--;

  if (currentTime <= 0) {

    if (adminResult !== null) {
      currentNumber = adminResult;
      adminResult = null;
    } else {
      currentNumber = Math.floor(Math.random() * 10);
    }

    if (currentNumber === 0 || currentNumber === 5) currentResult = "violet";
    else if ([1,3,7,9].includes(currentNumber)) currentResult = "green";
    else currentResult = "red";

    // 💰 RESULT
    bets.forEach(b => {
      let user = users.find(u => u.username === b.username);

      if (user) {
        if (b.color === currentResult) {
          user.balance += b.amount * 2;
          lastResults[b.username] = "win";
        } else {
          user.balance -= b.amount;
          lastResults[b.username] = "lose";
        }
      }
    });

    history.unshift({ number: currentNumber, color: currentResult });
    if (history.length > 10) history.pop();

    bets = [];
    currentTime = 30;
  }

}, 1000);

// 👤 SIGNUP
app.post("/signup", (req, res) => {
  users.push({
    username: req.body.username,
    password: req.body.password,
    balance: 1000
  });
  res.json({ message: "Signup success" });
});

// 🔐 LOGIN
app.post("/login", (req, res) => {
  const user = users.find(u =>
    u.username === req.body.username &&
    u.password === req.body.password
  );
  if (user) res.json(user);
  else res.status(401).json({ message: "Invalid login" });
});

// 🎮 BET
app.post("/bet", (req, res) => {
  let user = users.find(u => u.username === req.body.username);

  if (!user) return res.json({message:"User not found"});

  let amount = Number(req.body.amount);

  if (amount <= 0) return res.json({message:"Invalid"});
  if (user.balance < amount) return res.json({message:"No balance"});

  bets.push({
    username: req.body.username,
    amount,
    color: req.body.color
  });

  res.json({ message: "Bet placed" });
});

// 📡 STATUS
app.get("/game/status", (req, res) => {
  res.json({ time: currentTime, number: currentNumber, result: currentResult });
});

// 👤 USER
app.get("/user/:username", (req, res) => {
  res.json(users.find(u => u.username === req.params.username) || {});
});

// 🧠 RESULT
app.get("/last-result/:username", (req, res) => {
  res.json({ result: lastResults[req.params.username] });
});

// 📊 HISTORY
app.get("/history", (req, res) => {
  res.json(history);
});

// 💳 DEPOSIT
app.post("/deposit", (req, res) => {
  deposits.push({
    username: req.body.username,
    amount: req.body.amount,
    status: "pending"
  });
  res.json({ message: "Deposit request sent" });
});

// 💸 WITHDRAW
app.post("/withdraw", (req, res) => {
  withdraws.push({
    username: req.body.username,
    amount: req.body.amount,
    status: "pending"
  });
  res.json({ message: "Withdraw request sent" });
});


// ================= ADMIN =================

// 👑 DEPOSITS
app.get("/admin/deposits", checkAdmin, (req,res)=>{
  res.json(deposits);
});

// 👑 APPROVE DEPOSIT
app.post("/admin/approve", checkAdmin, (req,res)=>{
  let d = deposits[req.body.index];
  if(d && d.status==="pending"){
    let user = users.find(u=>u.username===d.username);
    if(user){
      user.balance += Number(d.amount);
      d.status="approved";
    }
  }
  res.json({message:"Deposit Approved"});
});

// 👑 WITHDRAW LIST
app.get("/admin/withdraws", checkAdmin, (req,res)=>{
  res.json(withdraws);
});

// 👑 APPROVE WITHDRAW
app.post("/admin/withdraw-approve", checkAdmin, (req,res)=>{
  let w = withdraws[req.body.index];
  if(w && w.status==="pending"){
    let user = users.find(u=>u.username===w.username);
    if(user){
      user.balance -= Number(w.amount);
      w.status="approved";
    }
  }
  res.json({message:"Withdraw Approved"});
});

// 👑 RESULT CONTROL (NUMBER + COLOR)
app.post("/admin/set", checkAdmin, (req,res)=>{

  if(req.body.number !== undefined){
    adminResult = Number(req.body.number);
  }

  if(req.body.color){
    if(req.body.color==="green")
      adminResult=[1,3,7,9][Math.floor(Math.random()*4)];

    if(req.body.color==="red")
      adminResult=[2,4,6,8][Math.floor(Math.random()*4)];

    if(req.body.color==="violet")
      adminResult=[0,5][Math.floor(Math.random()*2)];
  }

  res.json({message:"Result set"});
});

// 🚀 START
app.listen(3000, ()=>console.log("🚀 Server running"));