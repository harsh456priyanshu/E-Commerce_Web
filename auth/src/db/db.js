const mongoose = require('mongoose');

async function connectDB() {
    try{
       await mongoose.connect(process.env.MONGO_URI)
       console.log("Database connected Succesfully"); 
    } catch (err) {
        console.log("DataBase connection failed" , err);
    }
}

module.exports = connectDB;