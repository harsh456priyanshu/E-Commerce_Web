const { body, validationResult } = require('express-validator')

const responseWithValidatorErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
}

const registerUserValidations = [
    body('username')
        .isString()
        .withMessage("Username must be a String")
        .isLength({ min: 3 })
        .withMessage("user must be at least 3 caracters long"),
    body("email")
        .isEmail()
        .withMessage("Invalid email address"),
    body('password')
        .isLength({min: 6})
        .withMessage("Password must be at least 6 characters long"),
    body('fullName.firstName')
        .isString()
        .withMessage("Last name must be a string")
        .notEmpty()
        .withMessage("First name is Required"),
    body('fullName.lastName')
        .isString()
        .withMessage("Last name must be a string")
        .notEmpty()
        .withMessage("Last name is Required"),
    body('role')
        .optional()
        .isIn(['user' , 'seller'])
        .withMessage("Role must be either 'user or 'seller"),
    responseWithValidatorErrors
]


const loginUserValidators = [
    body('email')
        .optional()
        .isEmail()
        .withMessage('Username must be a String'),
    body('username')
        .optional()
        .isString()
        .withMessage('username must be a string'),
    body('password')
        .isLength({ min: 6})
        .withMessage('Password must be at least 6 characters long'),
    (req,res,next) => {
        if(!req.body.email && !req.body.username){
            return res.status(400).json({errors : [ { msg: 'Either eeemail or username is required'}]})
        }
        responseWithValidatorErrors(req, res ,next);
    }
]

const addUserAddressValidations = [
    body('street')
        .isString()
        .withMessage('Street must be a String')
        .notEmpty()
        .withMessage('Street is required'),
    body('city')
        .isString()
        .withMessage('City must be a String')
        .notEmpty()
        .withMessage('State must be a String'),
    body('state')
        .isString()
        .withMessage('State must be a String')
        .notEmpty()
        .withMessage("State is Required"),
    body('pincode')
        .isString()
        .withMessage('Pincode must be a string')
        .notEmpty()
        .withMessage('Pincode is Required')
        .bail()
        .matches(/^\d{4,}$/)
        .withMessage('Pincode must be at least 4 digits'),
    body('country')
        .isString()
        .withMessage('Country must be at least 4 digits')
        .notEmpty()
        .withMessage('country is Required'),
    body('phone')
        .optional()
        .isString()
        .withMessage('Phone must be a String')
        .bail()
        .matches(/^\d{10}$/)
        .withMessage('phone must be a vailid 10-digit number'),
    body('isDefault')
        .optional()
        .isBoolean()
        .withMessage('isDefault must be a boolean'),
    responseWithValidatorErrors    
]

module.exports = {
    registerUserValidations,
    loginUserValidators,
    addUserAddressValidations
}