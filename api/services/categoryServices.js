const brands = require("../models/brandsModel");
const category = require("../models/categoryModel");
const products = require("../models/productsModel");
const { successResponse, rejectResponse } = require("../utils/response");
const { uploadToS3 } = require("../utils/s3Uploader");
const { statusCode } = require("../utils/statusCode");
const { Op } = require("sequelize");

const getCategoriesUser = async (query) => {
  try {
    const gender = Number(query.gender);
    const catType = query.type;
    const status = query.status;
    const isAdmin = query.fetch === "admin"; // check admin mode

    const whereClause = {};
    if (!isNaN(gender)) {
      whereClause.parentId = gender;
    }
    if (catType) {
      whereClause.type = catType;
    }

    if (status) {
      whereClause.isActive = status === "true";
    }

    // ---------- Admin fetch ----------
    if (isAdmin) {
      const result = await category.findAll({
        where: whereClause,
        include: [
          {
            model: category,
            as: "parentCategory",
            attributes: ["id", "name"],
          },
        ],
        order: [["createdAt", "DESC"]],
      });

      return successResponse(statusCode.SUCCESS.OK, "Success!", result);
    }

    // ---------- User fetch (only categories with active products) ----------
    const categories = await category.findAll({
      where: whereClause,
      raw: true,
      order: [["createdAt", "DESC"]],
    });

    if (!categories.length) {
      return successResponse(statusCode.SUCCESS.OK, "Success!", []);
    }

    const categoryIds = categories.map((cat) => cat.id);

    const activeProducts = await products.findAll({
      where: {
        status: true,
        [Op.or]: [
          { catId: { [Op.in]: categoryIds } },
          { subCatId: { [Op.in]: categoryIds } },
        ],
      },
      attributes: ["catId", "subCatId"],
      raw: true,
    });

    const validCategoryIds = new Set();
    activeProducts.forEach((p) => {
      if (p.catId) validCategoryIds.add(p.catId);
      if (p.subCatId) validCategoryIds.add(p.subCatId);
    });

    const filteredCategories = categories.filter((cat) =>
      validCategoryIds.has(cat.id),
    );

    const parentIds = [
      ...new Set(filteredCategories.map((c) => c.parentId).filter(Boolean)),
    ];

    let parentMap = {};
    if (parentIds.length) {
      const parents = await category.findAll({
        where: { id: parentIds },
        attributes: ["id", "name"],
        raw: true,
      });

      parents.forEach((p) => {
        parentMap[p.id] = p;
      });
    }

    const finalResult = filteredCategories.map((cat) => ({
      ...cat,
      parentCategory: parentMap[cat.parentId] || null,
    }));

    return successResponse(statusCode.SUCCESS.OK, "Success!", finalResult);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getCategoryByIdUser = async (params) => {
  try {
    const result = await category.findOne({
      where: {
        id: params?.categoryId,
      },
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const addCategoryUser = async (payload, reqFiles) => {
  try {
    const data = {
      name: payload?.name,
      slug: payload?.slug,
      parentId: payload?.parentId,
      type: payload?.type,
    };
    const uploadedFiles = {};

    for (const [fieldName, files] of Object.entries(reqFiles)) {
      const file = files[0];
      const url = await uploadToS3(
        file.buffer,
        file.originalname,
        file.mimetype,
        "category-assets",
      );
      uploadedFiles[fieldName] = url;
    }
    data.image = uploadedFiles?.image;
    data.banner = uploadedFiles?.banner;
    const result = await category.create(data);

    if (result) return successResponse(statusCode.SUCCESS.CREATED, "Success!");
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateCategoryUser = async (params, payload, reqFiles) => {
  try {
    const isCategoryExist = await category.findOne({
      where: {
        id: params?.categoryId,
      },
    });
    if (
      isCategoryExist &&
      params?.categoryId !== "1" &&
      params?.categoryId !== "2" &&
      params?.categoryId !== "3"
    ) {
      const data = {
        name: payload?.name,
        slug: payload?.slug,
        parentId: payload?.parentId,
        type: payload?.type,
      };
      const uploadedFiles = {};

      for (const [fieldName, files] of Object.entries(reqFiles)) {
        const file = files[0];
        const url = await uploadToS3(
          file.buffer,
          file.originalname,
          file.mimetype,
          "category-assets",
        );
        uploadedFiles[fieldName] = url;
      }
      data.image = uploadedFiles?.image;
      data.banner = uploadedFiles?.banner;
      const result = await isCategoryExist.update(data);

      if (result)
        return successResponse(
          statusCode.SUCCESS.OK,
          "Category updated successfully!",
        );
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Category not found!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteCategoryUser = async (params) => {
  try {
    const isCategoryExist = await category.findOne({
      where: {
        id: params?.categoryId,
      },
    });
    if (
      isCategoryExist &&
      params?.categoryId !== "1" &&
      params?.categoryId !== "2" &&
      params?.categoryId !== "3"
    ) {
      const result = await isCategoryExist.destroy();
      if (result) {
        return successResponse(
          statusCode.SUCCESS.OK,
          "Category deleted successfully!",
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Category not found!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getCategoryHierarchyUser = async () => {
  try {
    // fetch all categories
    const allCategories = await category.findAll({
      raw: true,
      order: [["id", "ASC"]],
    });

    // Fetch only products that are active and select only required fields
    const allProducts = await products.findAll({
      where: { status: true },
      attributes: ["id", "catId", "subCatId"],
      raw: true,
    });

    // Build a category map with empty children & products
    const categoryMap = {};
    allCategories.forEach((cat) => {
      categoryMap[cat.id] = { ...cat, children: [], products: [] };
    });

    // Attach products to categories/subcategories
    allProducts.forEach((product) => {
      if (product.subCatId && categoryMap[product.subCatId]) {
        categoryMap[product.subCatId].products.push(product);
      } else if (product.catId && categoryMap[product.catId]) {
        categoryMap[product.catId].products.push(product);
      }
    });

    // Build hierarchy
    const hierarchy = [];
    allCategories.forEach((cat) => {
      if (cat.parentId && categoryMap[cat.parentId]) {
        categoryMap[cat.parentId].children.push(categoryMap[cat.id]);
      } else {
        // top-level category (super)
        hierarchy.push(categoryMap[cat.id]);
      }
    });

    // Recursive prune function optimized
    const pruneTree = (node) => {
      // Keep only children that survive pruning
      node.children = node.children.map(pruneTree).filter(Boolean);

      // Keep node if it has products or any surviving children
      if (node.products.length > 0 || node.children.length > 0) {
        return node;
      }
      return null;
    };

    const filteredHierarchy = hierarchy.map(pruneTree).filter(Boolean);

    return successResponse(
      statusCode.SUCCESS.OK,
      "Success!",
      filteredHierarchy,
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const subCategoryProductsUser = async (query) => {
  try {
    const { catId } = query;
    if (!catId) throw new Error("catId is required");

    // Fetch all categories
    const allCategories = await category.findAll({ raw: true });

    // Build map
    const categoryMap = {};
    allCategories.forEach((cat) => {
      categoryMap[cat.id] = { ...cat, children: [], products: [] };
    });

    // Build hierarchy
    allCategories.forEach((cat) => {
      if (cat.parentId && categoryMap[cat.parentId]) {
        categoryMap[cat.parentId].children.push(categoryMap[cat.id]);
      }
    });

    // Get all subcategory IDs recursively
    const getAllSubCategoryIds = (parentId) => {
      let ids = [parentId];
      const node = categoryMap[parentId];
      if (!node) return ids;
      for (const child of node.children) {
        ids = ids.concat(getAllSubCategoryIds(child.id));
      }
      return ids;
    };

    const allCatIds = getAllSubCategoryIds(Number(catId));

    // Fetch all products with JOIN on brand
    const allProducts = await products.findAll({
      where: {
        catId: allCatIds,
        status: true,
      },
      include: [
        {
          model: brands,
          attributes: ["name"],
          required: false,
        },
      ],
      raw: true,
      nest: true,
    });

    // Attach products to the correct category node
    allProducts.forEach((product) => {
      if (product.subCatId && categoryMap[product.subCatId]) {
        categoryMap[product.subCatId].products.push(product);
      } else if (categoryMap[product.catId]) {
        categoryMap[product.catId].products.push(product);
      }
    });

    // Return only selected category's tree (with nested products)
    return successResponse(
      statusCode.SUCCESS.OK,
      "Success!",
      categoryMap[catId],
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateCategoryStatusUser = async (body) => {
  try {
    const categoryIds = body?.category;
    const isActive = body?.isActive;

    if (!Array.isArray(categoryIds) || categoryIds.length === 0) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Categories array is required!",
      );
    }

    await category.update(
      {
        isActive,
        updatedAt: new Date(),
      },
      {
        where: { id: categoryIds },
      },
    );

    return successResponse(
      statusCode.SUCCESS.OK,
      "Categories updated successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

module.exports = {
  getCategoriesUser,
  getCategoryByIdUser,
  addCategoryUser,
  updateCategoryUser,
  deleteCategoryUser,
  getCategoryHierarchyUser,
  subCategoryProductsUser,
  updateCategoryStatusUser,
};
