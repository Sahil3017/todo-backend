const jwt = require('jsonwebtoken');

const fetchuser = (req, res, next) => {
  // 1. React se jo token aayega, wo header mein 'auth-token' naam se aayega
  const token = req.header('auth-token');
  
  // 2. Agar token nahi hai, toh yahin se bhaga do
  if (!token) {
    return res.status(401).send({ error: "Access Denied! login first" });
  }

  try {
    // 3. Token ko .env wale secret se verify karo
    const data = jwt.verify(token, process.env.JWT_SECRET);
    
    // 4. Token mein se user ki ID nikal kar request mein daal do
    if (data.user) {
      req.user = data.user; 
    } else {
      req.user = data; 
    } 
    
    // 5. Sab theek hai, ab aage ka code chalne do (next)
    next(); 
  } catch (error) {
    res.status(401).send({ error: "Invalid Token!" });
  }
}

module.exports = fetchuser;