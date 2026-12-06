const router = require('express').Router();
const Product = require('../models/product');

router.get('/findproduct/:barcode', async (req, res)=>{
    const product = await Product.findOne({barcode: req.params.barcode});
    if(!product){
        return res.status(404).json({message: 'Product not found'});
    }
    return res.json(product);
} );

module.exports = router;