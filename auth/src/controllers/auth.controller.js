const userModel = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const redis = require('../db/redis');


async function registerUser(req,res) {
    try{
        const { username , email , password , fullName : {firstName , lastName} , role} = req.body;


        const isUserAlreadyExixts =  await userModel.findOne({
            $or: [
                {username},
                {email}
            ]
        });

        if(isUserAlreadyExixts){
            return res.status(409).json({message: "Username or email already exists"});
        }
        const harsh = await bcrypt.hash(password , 10);

        const user = await userModel.create({
            username,
            email,
            password: harsh,
            fullName: {firstName , lastName},
            role: role || 'user'
        })

        const token = jwt.sign({
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        } , process.env.JWT_SECRET, { expiresIn: '1d'})

        res.cookie('token' , token, {
            httpOnly: true,
            secure: true,
            maxAge: 24 * 60 * 60 * 1000, //1 day
        })

        res.status(201).json({
            message: "user registered Successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                addresses: user.addresses
            }
        })
    }catch(err) {
        console.error("Error in registerUser:",err);
        res.status(500).json({message: "Interval server error"})
    }
}


async function loginUser(req,res) {
    try {
        const { username , email , password} = req.body;

        //find user with password selected

        const user = await userModel.findOne({ $or: [ {email} , {username}]
        }).select('+password');

        if(!user) {
            return res.status(401).json({ message : "invalid credentials"})
        }

        const isMatch = await bcrypt.compare(password , user.password || '');
        if(!isMatch) {
            return res.status(401).json({ message : "Invalid credentials"});
        }

        const token = jwt.sign({
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role
        }, process.env.JWT_SECRET , { expiresIn: '1d' });

        res.cookie('token' , token, {
            httpOnly: true,
            secure: true,
            maxAge: 24 * 60 * 60 *1000,
        });
        
        return res.status(200).json({
            message: "Logged in Successfully",
            user : {
                id: user._id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                role: user.role,
                addresses: user.addresses
            }
        });
    } catch(err) {
        console.error("Error in loginuser:" , err);
        return res.status(500).json({message: "Internal server error "});
    }   
}

async function getCurrentUser(req,res) {
    return res.status(200).json({
        message: "Current user fetched succesfully",
        user: req.user
    })
}

async function logoutUser(req,res) {

    const token = req.cookies.token;

    if(token) {
        await redis.set(`blacklist:${token}` , "true" , 'EX' , 24 * 60 * 60) //expries in 1 day
    }

    res.clearCookie('token' , {
        httpOnly: true,
        secure: true,
    });
    
    return res.status(200).json({message : "Logged out successfully"});


}

async function getUserAddresses(req,res) {
    const id = req.user.id;
    const user = await userModel.findById(id).select('addresses');
    if (!user) {
        return res.status(404).json({ message: "user not found" });
    }
    let defaultAddressId = null;
    if (user.addresses && user.addresses.length > 0) {
        const defaultAddr = user.addresses.find(a => a.isDefault === true);
        if (defaultAddr) defaultAddressId = defaultAddr._id;
    }
    return res.status(200).json({
        message: "User addresses fetched Successfully",
        addresses: user.addresses,
        defaultAddressId
    });
}


async function addUserAddresss(req,res) {

    const id = req.user.id;
    const { street, city, state, pincode, country, isDefault } = req.body;
    // If isDefault, unset previous default
    if (isDefault) {
        await userModel.updateMany({ _id: id }, { $set: { 'addresses.$[].isDefault': false } });
    }
    // Add the new address
    const user = await userModel.findById(id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    const newAddress = {
        street,
        city,
        state,
        zip: pincode,
        country,
        isDefault: !!isDefault
    };
    user.addresses.push(newAddress);
    await user.save();
    // Reload user to get updated addresses
    const updatedUser = await userModel.findById(id);
    const address = updatedUser.addresses[updatedUser.addresses.length - 1];
    let defaultAddressId = null;
    if (address.isDefault) defaultAddressId = String(address._id);
    return res.status(201).json({
        message: "Address added successfully",
        address,
        defaultAddressId
    });
}

async function deleteUserAddress(req,res) {

    const id = req.user.id;
    const { addressId } = req.params;

    const isAddressExists  = await userModel.findOne({ _id: id , 'addresses._id': addressId});


    if(!isAddressExists ) {
        return res.status(404).json({message: "Address not found"});
    }

    const user = await userModel.findByIdAndUpdate({_id: id} , {
        $pull: {
            addresses: { _id: addressId}
        }
    } , { new: true});

    if(!user) {
        return res.status(404).json({ message: "User not found"});
    }

    const addressExists = user.addresses.some(addr => addr._id.toString() === addressId);
    if(addressExists) {
        return res.status(500).json({message: "Failed to delete address"});

    }

    return res.status(200).json({
        message: "Address deleted successfully",
        addresses: user.addresses
    });

}


module.exports = {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser,
    getUserAddresses,
    addUserAddresss,
    deleteUserAddress
}