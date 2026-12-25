
const router = require('express').Router();

const Product = require('../models/product');
const Cart = require('../models/cart');
const authenticateUser = require('../middleware/validate.js');

router.post('/items', authenticateUser, async (req, res) => {
    try {
        // Extract barcode
        const { barcode } = req.body;

        if (!barcode) {
            return res.status(400).json({
                message: 'Barcode is not available'
            });
        }

        // Find product
        const product = await Product.findOne({ barcode });

        if (!product) {
            return res.status(404).json({
                message: 'Product not available'
            });
        }

        // Find user's cart
        let cart = await Cart.findOne({
            user: req.user.userId
        });

        // Create cart if it doesn't exist
        if (!cart) {
            cart = new Cart({
                user: req.user.userId,
                items: []
            });
        }

        // Check whether product already exists
        const existing = cart.items.find(
            item => item.product.toString() === product._id.toString()
        );

        if (existing) {
            existing.quantity += 1;
        } else {
            cart.items.push({
                product: product._id,
                quantity: 1
            });
        }

        // Save cart
        await cart.save();

        return res.status(200).json({
            message: 'Product added to cart successfully',
            cart
        });

    } catch (error) {
        console.error('Add to cart error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

router.get('/items', authenticateUser ,async(req, res)=>{
    try{
    const cart = await Cart.findOne({
        user: req.user.userId
    }).populate('items.product');

    if (!cart) {
            return res.status(200).json({
                message: 'Your cart is empty',
                cart: {
                    items: [],
                    total: 0
            }
        });
    }

    let total = 0;

    const item = cart.items.map(item =>{
        if(!item.product) return null;
        const subtotal = item.product.price  * item.quantity;
        total += subtotal;

        return{
            product: item.product,
            quantity : item.quantity,
            subtotal
        };

    }).filter(Boolean)
     return res.status(200).json({
            message: 'Cart fetched successfully',
            items: item,
            total: total
        });
    }catch (error) {
        console.error('Get cart error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }

})



router.patch('/items/:productId', authenticateUser, async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        // Validate quantity
        if (!Number.isInteger(quantity) || quantity < 0) {
            return res.status(400).json({
                message: 'Quantity must be a non-negative integer'
            });
        }

        // Find user's cart
        const cart = await Cart.findOne({
            user: req.user.userId
        });

        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        // Find product inside cart
        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        if (!existingItem) {
            return res.status(404).json({
                message: 'Product not found in cart'
            });
        }

        // Quantity zero means remove product
        if (quantity === 0) {
            cart.items = cart.items.filter(
                item => item.product.toString() !== productId
            );
        } else {
            existingItem.quantity = quantity;
        }

        // Save changes
        await cart.save();

        return res.status(200).json({
            message: quantity === 0
                ? 'Product removed from cart'
                : 'Quantity updated successfully',
            cart
        });

    } catch (error) {
        console.error('Update cart error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});


router.delete('/items/:productId', authenticateUser, async (req, res) => {
    try {
        const { productId } = req.params;

        // Find user's cart
        const cart = await Cart.findOne({
            user: req.user.userId
        });

        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        // Check whether product exists in cart
        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        if (!existingItem) {
            return res.status(404).json({
                message: 'Product not found in cart'
            });
        }

        // Remove product from cart
        cart.items = cart.items.filter(
            item => item.product.toString() !== productId
        );

        // Save updated cart
        await cart.save();

        return res.status(200).json({
            message: 'Product removed from cart successfully',
            cart
        });

    } catch (error) {
        console.error('Remove cart item error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});


router.delete('/clear', authenticateUser, async (req, res) => {
    try {
        // 1. Find the logged-in user's cart
        const cart = await Cart.findOne({
            user: req.user.userId
        });

        // 2. Check whether cart exists
        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        // 3. Empty the cart
        cart.items = [];

        // 4. Save changes
        await cart.save();

        // 5. Send response
        return res.status(200).json({
            message: 'Cart cleared successfully',
            cart
        });

    } catch (error) {
        console.error('Clear cart error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});

router.post('/validate', authenticateUser, async (req, res) => {
    try {
        // 1. Find the logged-in user's cart
        const cart = await Cart.findOne({
            user: req.user.userId
        }).populate('items.product');

        // 2. Check whether cart exists
        if (!cart) {
            return res.status(404).json({
                message: 'Cart not found'
            });
        }

        // 3. Check whether cart is empty
        if (cart.items.length === 0) {
            return res.status(400).json({
                message: 'Your cart is empty'
            });
        }

        // 4. Validate products and calculate total
        let total = 0;

        for (const item of cart.items) {
            if (!item.product) {
                return res.status(400).json({
                    message: 'Cart contains an invalid product'
                });
            }

            total += item.product.price * item.quantity;
        }

        // 5. Return validated cart details
        return res.status(200).json({
            message: 'Cart validated successfully',
            total,
            itemCount: cart.items.length
        });

    } catch (error) {
        console.error('Cart validation error:', error);

        return res.status(500).json({
            message: 'Internal server error'
        });
    }
});



module.exports = router;
