import { Request, Response } from 'express';
import Product from '../models/Product';

export const getProducts = async (req: Request, res: Response) => {
  const category = req.query.category;
  const keyword = req.query.keyword ? {
    name: {
      $regex: req.query.keyword,
      $options: 'i',
    },
  } : {};

  let query: any = { ...keyword };
  if (category) {
    query.category = category;
  }

  const products = await Product.find(query);
  res.json(products);
};

export const getProductById = async (req: Request, res: Response) => {
  const product = await Product.findById(req.params.id);
  if (product) {
    res.json(product);
  } else {
    res.status(404).json({ message: 'Product not found' });
  }
};

export const createProduct = async (req: Request, res: Response) => {
  const { name, description, category, image, variants, isBestSeller } = req.body;
  const product = new Product({
    name, description, category, image, variants, isBestSeller
  });
  const createdProduct = await product.save();
  res.status(201).json(createdProduct);
};

export const updateProduct = async (req: Request, res: Response) => {
  const { name, description, category, image, variants, isBestSeller } = req.body;
  const product = await Product.findById(req.params.id);

  if (product) {
    product.name = name;
    product.description = description;
    product.category = category;
    product.image = image;
    product.variants = variants;
    product.isBestSeller = isBestSeller;

    const updatedProduct = await product.save();
    res.json(updatedProduct);
  } else {
    res.status(404).json({ message: 'Product not found' });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  const product = await Product.findById(req.params.id);
  if (product) {
    await product.deleteOne();
    res.json({ message: 'Product removed' });
  } else {
    res.status(404).json({ message: 'Product not found' });
  }
};
