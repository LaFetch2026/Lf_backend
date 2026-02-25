const { successResponse, rejectResponse } = require("../utils/response");
const { statusCode } = require("../utils/statusCode");
const products = require("../models/productsModel");
const brands = require("../models/brandsModel");
const category = require("../models/categoryModel");
const { responseMessages } = require("../utils/dataUtils");
const productVariants = require("../models/productVariantModel");
const { syncShopifyProducts } = require("../shopify/shopifyDBSync");
const { uploadToS3 } = require("../utils/s3Uploader");
const productSizeCharts = require("../models/productSizeChartsModel");
const shopifyAccounts = require("../models/shopifyAccountsModel");
const productCollection = require("../models/productCollectionModel");
const { Op, Sequelize } = require("sequelize");
const { sequelize } = require("../db/dbConfig");
const inventories = require("../models/inventoriesModel");
const vendors = require("../models/vendorsModel");
const returnPolicies = require("../models/returnPolicyModel");
const productCollectionMap = require("../models/productCollectionMapModel");
const hsnCodes = require("../models/hsnCodesModel");

// products
const getProductsUser = async (query) => {
  try {
    const genderParam = Number(query.gender);
    const catId = Number(query.catId);
    const subCatId = Number(query.subCatId);
    const status = Number(query?.status);

    // Pagination inputs
    const hasPagination = query.page !== undefined;
    let limit, offset, page;
    if (hasPagination) {
      page = Number(query.page) || 1;
      limit = 24;
      offset = (page - 1) * limit;
    }

    const whereClause = {
      ...(query?.status && { status: status === 1 }),
    };

    if (genderParam) whereClause.superCatId = genderParam;
    if (catId) whereClause.catId = catId;
    if (subCatId) whereClause.subCatId = subCatId;

    const includeClause = [];

    if (query?.of) {
      whereClause.vendorId = query.of;
    } else {
      includeClause.push({
        model: brands,
        attributes: ["name"],
      });
    }

    includeClause.push({
      model: productVariants,
      as: "variants",
      attributes: ["id", "selectedOptions"],
      include: [
        {
          model: inventories,
          attributes: ["availableStock", "reservedStock"],
        },
      ],
    });

    const result = await products.findAndCountAll({
      where: whereClause,
      distinct: true,
      include: includeClause,
      order: [["id", "DESC"]],
      ...(hasPagination && { limit, offset }),
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", {
      currentPage: page,
      perPage: limit,
      totalProducts: result.count,
      totalPages: Math.ceil(result.count / limit),
      products: result.rows,
    });
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getProductByIdUser = async (params) => {
  try {
    const identifier = params?.productId;

    let whereCondition;

    if (!isNaN(identifier) && identifier !== "") {
      whereCondition = { id: Number(identifier) };
    } else {
      whereCondition = { slug: identifier };
    }
    const product = await products.findOne({
      where: {
        whereCondition,
      },
      include: [brands, category],
    });

    if (product) {
      const variants = await productVariants.findAll({
        where: { productId: product.id },
        include: inventories,
      });

      const returnPolicy = await returnPolicies.findOne({
        where: {
          brandId: product.brandId,
          isActive: true, // only active policies
        },
        attributes: ["id", "name", "description"],
      });

      const result = {
        ...product.toJSON(),
        variants,
        returnPolicy,
      };

      return successResponse(statusCode.SUCCESS.OK, "Success!", result);
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        responseMessages.PRODUCT_NOT_EXIST,
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateProductUser = async (params, body, reqFiles) => {
  try {
    const isProductExist = await products.findByPk(params?.productId);
    if (isProductExist) {
      const data = {
        type: body?.type,
        title: body?.title,
        shortDescription: body?.shortDescription,
        description: body?.description,
        slug: body?.slug,
        tags: JSON.parse(body?.tags),

        superCatId: body?.superCatId,
        catId: body?.catId,
        subCatId: body?.subCatId,
        brandId: body?.brandId,

        // HSN code (optional - validates if provided)
        hsnCodeId: body?.hsnCodeId || null,

        isFeatured: body?.isFeatured,

        sku: body?.sku,
        lfSku: body?.lfSku,

        seoTitle: body?.seoTitle,
        seoDescription: body?.seoDescription,

        targetGenders: JSON.parse(body?.targetGenders),
        fabrics: JSON.parse(body?.fabrics),
        colorPatterns: JSON.parse(body?.colorPatterns),

        hasCOD: body?.hasCOD,
        hasExchange: body?.hasExchange,
        exchangeDays: body?.exchangeDays,
        manufacturingAmount: body?.manufacturingAmount,
        mrp: body?.mrp,
        msp: body?.msp,
        lfMsp: body?.lfMsp,
        netAmount: body?.netAmount,

        weight: body?.weight,
        length: body?.length,
        breadth: body?.breadth,
        height: body?.height,

        updatedAt: new Date(),
      };

      // Handle multiple image uploads
      if (reqFiles?.image && reqFiles.image.length > 0) {
        const urls = [];
        for (const image of reqFiles.image) {
          const url = await uploadToS3(
            image.buffer,
            image.originalname,
            image.mimetype,
            "product-assets",
          );
          urls.push(url);
        }

        data.imageUrls = urls;
      }

      const result = await isProductExist.update(data);

      if (body?.collectionIds) {
        const collectionIds = Array.isArray(body.collectionIds)
          ? body.collectionIds
          : JSON.parse(body.collectionIds);

        // Remove old mappings
        await productCollectionMap.destroy({
          where: { productId: result.id },
        });

        // Add new mappings
        if (collectionIds.length) {
          const mappings = collectionIds.map((collectionId) => ({
            productId: result.id,
            collectionId,
          }));

          await productCollectionMap.bulkCreate(mappings, {
            ignoreDuplicates: true,
          });
        }
      }

      if (body?.variants) {
        const variants = JSON.parse(body?.variants);
        if (variants.length) {
          let lowestPrice = Number.POSITIVE_INFINITY;
          for (const variantEdge of variants) {
            const price = parseFloat(variantEdge.price);

            if (price && price < lowestPrice) {
              lowestPrice = price;
            }

            const variantData = {
              productId: result.id,
              title: variantEdge.title,
              price: price,
              selectedOptions: variantEdge.selectedOptions,
            };

            const isVariantAdded = await productVariants.create(variantData);

            let inventoryData = {
              variantId: isVariantAdded.id,
              availableStock: variantEdge.inventoryQuantity,
              warehouseId: variantEdge.warehouseId,
              lastSyncedAt: new Date(),
            };

            await inventories.create(inventoryData);
          }

          // Update product basePrice with lowest variant price (without GST)

          if (lowestPrice !== Number.POSITIVE_INFINITY) {
            await result.update({ basePrice: lowestPrice });
          }
        }
      }
      return successResponse(statusCode.SUCCESS.OK, "Success!", result);
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        responseMessages.PRODUCT_NOT_EXIST,
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateProductStatusUser = async (body) => {
  try {
    const productIds = body?.products;
    const status = body?.status;

    if (!Array.isArray(productIds) || productIds.length === 0) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Products array is required!",
      );
    }

    await products.update(
      {
        status,
        updatedAt: new Date(),
      },
      {
        where: { id: productIds },
      },
    );

    return successResponse(
      statusCode.SUCCESS.OK,
      "Products updated successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const onboardProductUser = async (body, reqFiles) => {
  try {
    // Validate HSN code if provided
    if (body?.hsnCodeId) {
      const hsnExists = await hsnCodes.findByPk(body.hsnCodeId);
      if (!hsnExists) {
        return rejectResponse(
          statusCode.CLIENT_ERROR.BAD_REQUEST,
          "Invalid HSN code ID. Please select a valid HSN code.",
        );
      }
    }

    const data = {
      type: body?.type,
      title: body?.title,
      shortDescription: body?.shortDescription,
      description: body?.description,
      slug: body?.slug,
      tags: JSON.parse(body?.tags),

      superCatId: body?.superCatId,
      catId: body?.catId,
      subCatId: body?.subCatId,
      brandId: body?.brandId,

      // HSN code (optional - validates if provided)
      hsnCodeId: body?.hsnCodeId || null,

      isFeatured: body?.isFeatured,

      sku: body?.sku,
      lfSku: body?.lfSku,

      seoTitle: body?.seoTitle,
      seoDescription: body?.seoDescription,

      targetGenders: JSON.parse(body?.targetGenders),
      fabrics: JSON.parse(body?.fabrics),
      colorPatterns: JSON.parse(body?.colorPatterns),

      publishedAt: new Date().toISOString().split(".")[0] + "Z",
      addedFrom: "admin",

      hasCOD: body?.hasCOD,
      hasExchange: body?.hasExchange,
      exchangeDays: body?.exchangeDays,
      manufacturingAmount: body?.manufacturingAmount,
      mrp: body?.mrp,
      msp: body?.msp,
      lfMsp: body?.lfMsp,
      netAmount: body?.netAmount,

      weight: body?.weight,
      length: body?.length,
      breadth: body?.breadth,
      height: body?.height,
    };

    // Handle multiple image uploads
    if (reqFiles?.image && reqFiles.image.length > 0) {
      const urls = [];
      for (const image of reqFiles.image) {
        const url = await uploadToS3(
          image.buffer,
          image.originalname,
          image.mimetype,
          "product-assets",
        );
        urls.push(url);
      }

      data.imageUrls = urls;
    }

    const result = await products.create(data);

    if (result) {
      if (body?.collectionIds) {
        const collectionIds = Array.isArray(body.collectionIds)
          ? body.collectionIds
          : JSON.parse(body.collectionIds);

        if (collectionIds.length) {
          const mappings = collectionIds.map((collectionId) => ({
            productId: result.id,
            collectionId,
          }));

          await productCollectionMap.bulkCreate(mappings, {
            ignoreDuplicates: true, // safety for unique index
          });
        }
      }

      // ---------------------------------------
      // VARIANT IMAGE UPLOAD (variantImage_0…)
      // ---------------------------------------
      const variantImagesMap = {};

      // reqFiles may be object or array depending on multer config
      const allFiles = Array.isArray(reqFiles)
        ? reqFiles
        : Object.values(reqFiles).flat();

      for (const file of allFiles) {
        if (file.fieldname?.startsWith("variantImage_")) {
          const index = file.fieldname.split("_")[1]; // "0", "1", "2"

          const url = await uploadToS3(
            file.buffer,
            file.originalname,
            file.mimetype,
            "variant-assets",
          );

          if (!variantImagesMap[index]) variantImagesMap[index] = [];
          variantImagesMap[index].push(url);
        }
      }

      // --------------------------
      // HANDLE VARIANTS
      // --------------------------
      let lowestPrice = Number.POSITIVE_INFINITY;
      const variants = JSON.parse(body?.variants);

      for (let i = 0; i < variants.length; i++) {
        const variantEdge = variants[i];
        const price = parseFloat(variantEdge.price);

        if (price && price < lowestPrice) lowestPrice = price;

        const variantData = {
          title: variantEdge.title.toUpperCase(),
          price: price,
          selectedOptions: variantEdge.selectedOptions,
          productId: result.id,

          // only 1 image per variant
          imageSrc: variantImagesMap[i]?.[0] || null,
        };

        const isVariantAdded = await productVariants.create(variantData);

        await inventories.create({
          variantId: isVariantAdded.id,
          availableStock: variantEdge.inventoryQuantity,
          warehouseId: variantEdge.warehouseId,
          lastSyncedAt: new Date(),
        });
      }

      // Update product basePrice with lowest variant price (without GST)
      if (lowestPrice !== Number.POSITIVE_INFINITY) {
        await result.update({ basePrice: lowestPrice });
      }
    }

    return successResponse(
      statusCode.SUCCESS.CREATED,
      "Product added successfully!",
    );
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateProductVariantUser = async (params, body, reqFile) => {
  try {
    const isVariantExist = await productVariants.findOne({
      where: {
        id: params?.variantId,
      },
    });
    if (isVariantExist) {
      let imageSrc = isVariantExist.imageSrc;

      if (reqFile) {
        imageSrc = await uploadToS3(
          reqFile.buffer,
          reqFile.originalname,
          reqFile.mimetype,
          "variant-assets",
        );
      }

      const data = {
        title: body?.title,
        price: body?.price,
        selectedOptions: body?.selectedOptions,
        imageSrc,
        updatedAt: new Date(),
      };
      const result = await isVariantExist.update(data);
      if (result) {
        const findInventory = await inventories.findOne({
          where: {
            variantId: params?.variantId,
          },
        });
        if (findInventory) {
          let inventoryData = {
            variantId: params?.variantId,
            availableStock: body.inventoryQuantity,
            reservedStock: body.reservedStock,
            warehouseId: body.warehouseId,
            lastSyncedAt: new Date(),
          };
          await findInventory.update(inventoryData);
        }

        return successResponse(
          statusCode.SUCCESS.OK,
          "Product variant updated successfully!",
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Product variant doesn't exist!",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteProductVariantUser = async (params) => {
  try {
    const isVariantExist = await productVariants.findOne({
      where: {
        id: params?.variantId,
      },
    });
    if (isVariantExist) {
      const inventory = await inventories.findOne({
        where: { variantId: params?.variantId },
      });

      if (inventory) {
        await inventory.destroy();
      }

      await isVariantExist.destroy();

      return successResponse(
        statusCode.SUCCESS.OK,
        "Product variant and inventory deleted successfully!",
      );
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        responseMessages.PRODUCT_NOT_EXIST,
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteProductUser = async (productIds) => {
  try {
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Product IDs array is required",
      );
    }

    const t = await sequelize.transaction();

    try {
      // get all variants of products
      const variants = await productVariants.findAll({
        where: { productId: productIds },
        attributes: ["id"],
        transaction: t,
      });

      const variantIds = variants.map((v) => v.id);

      if (variantIds.length > 0) {
        // delete all inventories of these variants
        await inventories.destroy({
          where: { variantId: variantIds },
          transaction: t,
        });

        // delete the variants
        await productVariants.destroy({
          where: { id: variantIds },
          transaction: t,
        });
      }

      // delete the products
      const deletedProducts = await products.destroy({
        where: { id: productIds },
        transaction: t,
      });

      // commit
      await t.commit();

      return successResponse(
        statusCode.SUCCESS.OK,
        `${deletedProducts} product(s) deleted successfully!`,
      );
    } catch (err) {
      await t.rollback();
      throw err;
    }
  } catch (error) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER,
      error.message,
    );
  }
};

const syncProductsUser = async (query) => {
  try {
    const vendorId = query?.vendorId;
    if (vendorId) {
      const getShopifyCred = await shopifyAccounts.findOne({
        where: {
          vendorId,
        },
      });
      if (getShopifyCred) {
        const SHOPIFY_API_URL = getShopifyCred?.apiURL;
        const ACCESS_TOKEN = getShopifyCred?.accessToken;

        const result = await syncShopifyProducts(
          SHOPIFY_API_URL,
          ACCESS_TOKEN,
          vendorId,
        );

        return successResponse(result?.status, result?.message);
      } else {
        return rejectResponse(
          statusCode.CLIENT_ERROR.NOT_FOUND,
          "No shopify account linked with the vendor",
        );
      }
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Please provide vendor ID",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getSizeChartsUser = async (query) => {
  try {
    const includeClause = [
      {
        model: brands,
        attributes: ["id", "name"],
      },
      {
        model: category,
        as: "superCategory",
        attributes: ["id", "name"],
      },
      {
        model: category,
        as: "category",
        attributes: ["id", "name"],
      },
      {
        model: category,
        as: "subCategory",
        attributes: ["id", "name"],
      },
    ];

    if (query?.of) {
      includeClause.push({
        model: brands,
        required: true,
        attributes: ["id", "name"],
        include: [
          {
            model: vendors,
            where: { id: query?.of },
            attributes: [],
            through: { attributes: [] },
            required: true,
          },
        ],
      });
    }

    const result = await productSizeCharts.findAll({
      include: includeClause,
      order: [["id", "DESC"]],
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", result);
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const fetchSizeChartUser = async (query) => {
  try {
    const result = await productSizeCharts.findOne({
      where: {
        brandId: query?.brandId,
        superCatId: query?.superCatId,
        catId: query?.catId,
        subCatId: query?.subCatId,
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

const addSizeChartUser = async (payload, reqFiles) => {
  try {
    const isSizeChartExist = await productSizeCharts.findOne({
      where: {
        title: payload?.title,
      },
    });
    if (isSizeChartExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.CONFLICT,
        "Size chart already exist with same title",
      );
    } else {
      const data = {
        title: payload?.title,
        brandId: payload?.brandId,
        superCatId: payload?.superCatId,
        catId: payload?.catId,
        subCatId: payload?.subCatId,
        clothingType: payload?.clothingType,
        sizeChartData: payload?.sizeChartData,
      };
      if (Object.keys(reqFiles).length) {
        const image = reqFiles?.sizeGuideImage[0];
        if (image) {
          const url = await uploadToS3(
            image.buffer,
            image.originalname,
            image.mimetype,
            "size-chart-assets",
          );
          data.sizeGuideImage = url;
        }
      }
      const result = await productSizeCharts.create(data);
      if (result) {
        return successResponse(statusCode.SUCCESS.OK, "Success!", result);
      }
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const updateSizeChartUser = async (params, payload, reqFiles) => {
  try {
    const isSizeChartExist = await productSizeCharts.findOne({
      where: {
        id: params?.sizeChartId,
      },
    });
    if (!isSizeChartExist) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Size chart doesn't exist",
      );
    } else {
      if (payload?.title && payload?.title !== isSizeChartExist.title) {
        const isTitleTaken = await productSizeCharts.findOne({
          where: { title: payload.title },
        });
        if (isTitleTaken) {
          return rejectResponse(
            statusCode.CLIENT_ERROR.CONFLICT,
            "Title already in use",
          );
        }
      }
      const data = {
        title: payload?.title,
        brandId: payload?.brandId,
        superCatId: payload?.superCatId,
        catId: payload?.catId,
        subCatId: payload?.subCatId,
        clothingType: payload?.clothingType,
        sizeChartData: payload?.sizeChartData,
      };
      if (Object.keys(reqFiles).length) {
        const image = reqFiles?.sizeGuideImage[0];
        if (image) {
          const url = await uploadToS3(
            image.buffer,
            image.originalname,
            image.mimetype,
            "size-chart-assets",
          );
          data.sizeGuideImage = url;
        }
      }
      const result = await isSizeChartExist.update(data);
      if (result) {
        return successResponse(statusCode.SUCCESS.OK, "Success!", result);
      }
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const deleteSizeChartUser = async (params) => {
  try {
    const isSizeChartExist = await productSizeCharts.findOne({
      where: {
        id: params?.sizeChartId,
      },
    });
    if (isSizeChartExist) {
      const result = await isSizeChartExist.destroy();
      if (result) return successResponse(statusCode.SUCCESS.OK, "Success!");
    } else {
      return rejectResponse(
        statusCode.CLIENT_ERROR.NOT_FOUND,
        "Size chart doesn't exist",
      );
    }
  } catch (err) {
    throw rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err?.message,
    );
  }
};

const getSizeChartByIdUser = async (params) => {
  try {
    const result = await productSizeCharts.findOne({
      where: {
        id: params?.sizeChartId,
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

const productSuggestionUser = async (query) => {
  try {
    const search = query?.key?.trim();
    if (!search) {
      return rejectResponse(
        statusCode.CLIENT_ERROR.BAD_REQUEST,
        "Search term is required!",
      );
    }

    const likeSearch = `%${search.toLowerCase()}%`;

    // Fetch matching products with brand/category names
    const result = await products.findAll({
      attributes: [
        "title",
        "tags",
        "brandId",
        "superCatId",
        "catId",
        "subCatId",
      ],
      where: {
        status: true,
        [Op.or]: [
          // Title match
          sequelize.where(
            sequelize.fn("lower", sequelize.col("products.title")),
            { [Op.like]: likeSearch },
          ),
          // Tags match
          sequelize.where(
            sequelize.literal(
              `EXISTS (
                SELECT 1
                FROM unnest("products"."tags") AS tag
                WHERE lower(tag) LIKE '${likeSearch}'
              )`,
            ),
            true,
          ),
          // Brand name match
          sequelize.where(
            sequelize.literal(
              `EXISTS (
                SELECT 1
                FROM brands
                WHERE brands.id = "products"."brandId"
                  AND lower(brands.name) LIKE '${likeSearch}'
              )`,
            ),
            true,
          ),
          // Super category match
          sequelize.where(
            sequelize.literal(
              `EXISTS (
                SELECT 1
                FROM categories
                WHERE categories.id = "products"."superCatId"
                  AND lower(categories.name) LIKE '${likeSearch}'
              )`,
            ),
            true,
          ),
          // Category match
          sequelize.where(
            sequelize.literal(
              `EXISTS (
                SELECT 1
                FROM categories
                WHERE categories.id = "products"."catId"
                  AND lower(categories.name) LIKE '${likeSearch}'
              )`,
            ),
            true,
          ),
          // Sub category match
          sequelize.where(
            sequelize.literal(
              `EXISTS (
                SELECT 1
                FROM categories
                WHERE categories.id = "products"."subCatId"
                  AND lower(categories.name) LIKE '${likeSearch}'
              )`,
            ),
            true,
          ),
        ],
      },
    });

    // Build keyword count map
    const suggestionMap = {};

    for (const item of result) {
      const lowerSearch = search.toLowerCase();

      // Title
      if (item.title?.toLowerCase().includes(lowerSearch)) {
        suggestionMap[item.title] = (suggestionMap[item.title] || 0) + 1;
      }

      // Tags
      if (item.tags?.length) {
        item.tags.forEach((tag) => {
          if (tag.toLowerCase().includes(lowerSearch)) {
            suggestionMap[tag] = (suggestionMap[tag] || 0) + 1;
          }
        });
      }

      // Brand name
      if (item.brandId) {
        const brand = await brands.findByPk(item.brandId, {
          attributes: ["name"],
        });
        if (brand?.name?.toLowerCase().includes(lowerSearch)) {
          suggestionMap[brand.name] = (suggestionMap[brand.name] || 0) + 1;
        }
      }

      // Categories
      const categoryIds = [item.superCatId, item.catId, item.subCatId].filter(
        Boolean,
      );
      for (const catId of categoryIds) {
        const cat = await category.findByPk(catId, { attributes: ["name"] });
        if (cat?.name?.toLowerCase().includes(lowerSearch)) {
          suggestionMap[cat.name] = (suggestionMap[cat.name] || 0) + 1;
        }
      }
    }

    // Convert map to array and sort by count descending
    const suggestions = Object.entries(suggestionMap)
      .map(([keyword, count]) => ({ keyword, count }))
      .sort((a, b) => b.count - a.count);

    return successResponse(
      statusCode.SUCCESS.OK,
      "Suggestions fetched successfully!",
      suggestions.slice(0, 10),
    );
  } catch (error) {
    console.error("productSuggestionUser error:", error);
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      "Something went wrong!",
    );
  }
};

const getBrandProductsUser = async (payload) => {
  try {
    const productsList = await products.findAll({
      where: {
        brandId: payload?.brandId,
        status: true,
      },
      attributes: ["id", "title", "basePrice"],
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Data fetched successfully!",
      productsList,
    );
  } catch (error) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      "Something went wrong!",
    );
  }
};

const viewProductVariantsUser = async (payload) => {
  try {
    const result = await productVariants.findAll({
      where: {
        productId: payload?.productId,
      },
      attributes: ["id", "title", "price"],
      include: [
        {
          model: inventories,
          attributes: ["id", "availableStock", "reservedStock"],
        },
      ],
    });
    return successResponse(
      statusCode.SUCCESS.OK,
      "Product variants fetched successfully!",
      result,
    );
  } catch (error) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      "Something went wrong!",
    );
  }
};

const filterProductsUser = async (query) => {
  try {
    const {
      sort,
      brandIds,
      minPrice,
      maxPrice,
      superCatId,
      catId,
      subCatId,
      brandId,
      collectionId,
      key,
      color,
      size,
      page = 1,
      limit = 20,
    } = query;

    const pageNumber = Math.max(parseInt(page, 10), 1);
    const pageSize = Math.min(parseInt(limit, 10) || 20, 100);
    const offset = (pageNumber - 1) * pageSize;

    const where = { ...(query?.status && { status: true }) };

    // Basic filters
    if (superCatId) where.superCatId = superCatId;
    if (catId) where.catId = catId;
    if (subCatId) where.subCatId = subCatId;
    if (brandId) where.brandId = brandId;

    if (brandIds) {
      const brandArray = Array.isArray(brandIds)
        ? brandIds
        : brandIds.split(",").filter(Boolean);
      if (brandArray.length) {
        where.brandId = { [Op.in]: brandArray };
      }
    }

    if (minPrice && maxPrice) {
      where.basePrice = { [Op.between]: [minPrice, maxPrice] };
    } else if (minPrice) {
      where.basePrice = { [Op.gte]: minPrice };
    } else if (maxPrice) {
      where.basePrice = { [Op.lte]: maxPrice };
    }

    // Sorting
    let order = [["createdAt", "DESC"]];
    switch (sort) {
      case "price_asc":
        order = [[Sequelize.literal('"basePrice"'), "ASC"]];
        break;
      case "price_desc":
        order = [[Sequelize.literal('"basePrice"'), "DESC"]];
        break;
      case "rating":
        order = [[Sequelize.literal("rating"), "DESC"]];
        break;
      case "discount":
        order = [
          [
            Sequelize.literal(
              '((products."mrp" - products."basePrice") / NULLIF(products."mrp", 0)) * 100',
            ),
            "DESC",
          ],
        ];
        break;
      case "whats_new":
        order = [["createdAt", "DESC"]];
        break;
    }

    // Variants filtering
    const normalize = (v) =>
      v
        .toLowerCase()
        .replace(/[\s\-_&/()]/g, "")
        .trim();
    const toArray = (val) =>
      typeof val === "string" ? val.split(",").map((v) => normalize(v)) : [];
    const colors = toArray(color);
    const sizes = toArray(size);

    const variantConditions = [];
    const normalizeRegex = "[^a-z0-9]";

    if (colors.length) {
      variantConditions.push({
        [Op.or]: colors.map((c) =>
          Sequelize.where(
            Sequelize.fn(
              "regexp_replace",
              Sequelize.fn(
                "lower",
                Sequelize.cast(
                  Sequelize.col("variants.selectedOptions"),
                  "text",
                ),
              ),
              normalizeRegex,
              "",
              "g",
            ),
            { [Op.like]: `%${c}%` },
          ),
        ),
      });
    }

    if (sizes.length) {
      variantConditions.push({
        [Op.or]: sizes.map((s) =>
          Sequelize.where(
            Sequelize.fn(
              "regexp_replace",
              Sequelize.fn(
                "lower",
                Sequelize.cast(
                  Sequelize.col("variants.selectedOptions"),
                  "text",
                ),
              ),
              normalizeRegex,
              "",
              "g",
            ),
            { [Op.like]: `%${s}%` },
          ),
        ),
      });
    }

    // Build include array
    const include = [
      {
        model: brands,
        as: "brand",
        attributes: ["id", "name"],
        required: false,
      },
      {
        model: productVariants,
        as: "variants",
        required: variantConditions.length > 0,
        where: variantConditions.length
          ? { [Op.and]: variantConditions }
          : undefined,
      },
    ];

    if (collectionId) {
      include.push({
        model: productCollection,
        as: "collections",
        where: { id: collectionId },
        through: { attributes: [] },
        required: true,
      });
    }

    // Enhanced search across product title/tags, product ID, brands, and categories
    if (key && key.trim()) {
      const searchWords = key.trim().toLowerCase().split(/\s+/); // split by spaces

      const andConditions = searchWords.map((word) => {
        // Use word-boundary regex: \yword\y
        const escapedWord = word.replace(/'/g, "''");
        return {
          [Op.or]: [
            // Title exact word match
            Sequelize.literal(`"products"."title" ~* '\\y${escapedWord}\\y'`),
            // Tags array exact word match
            Sequelize.literal(
              `EXISTS (
            SELECT 1 FROM unnest("products"."tags") AS tag
            WHERE tag ~* '\\y${escapedWord}\\y'
          )`,
            ),
            // Super category exact word match
            Sequelize.literal(
              `EXISTS (
            SELECT 1 FROM categories
            WHERE categories.id = "products"."superCatId"
              AND categories.name ~* '\\y${escapedWord}\\y'
          )`,
            ),
            // Category exact word match
            Sequelize.literal(
              `EXISTS (
            SELECT 1 FROM categories
            WHERE categories.id = "products"."catId"
              AND categories.name ~* '\\y${escapedWord}\\y'
          )`,
            ),
            // Sub category exact word match
            Sequelize.literal(
              `EXISTS (
            SELECT 1 FROM categories
            WHERE categories.id = "products"."subCatId"
              AND categories.name ~* '\\y${escapedWord}\\y'
          )`,
            ),
            // Brand exact word match
            Sequelize.literal(
              `EXISTS (
            SELECT 1 FROM brands
            WHERE brands.id = "products"."brandId"
              AND brands.name ~* '\\y${escapedWord}\\y'
          )`,
            ),
          ],
        };
      });

      where[Op.and] = andConditions;
    }

    const productAttributes = [
      "id",
      "title",
      "basePrice",
      "brandId",
      "mrp",
      "imageUrls",
      "rating",
      "status",
      "createdAt",
    ];

    const { rows, count } = await products.findAndCountAll({
      attributes: productAttributes,
      where,
      include,
      order,
      limit: pageSize,
      offset,
      distinct: true, // IMPORTANT for include
    });

    return successResponse(
      statusCode.SUCCESS.OK,
      "Products fetched successfully!",
      {
        products: rows,
        pagination: {
          totalItems: count,
          totalPages: Math.ceil(count / pageSize),
          currentPage: pageNumber,
          pageSize,
        },
      },
    );
  } catch (error) {
    console.error("filterProductsUser error:", error);
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      "Something went wrong!",
    );
  }
};

const filterMetadataUser = async (query) => {
  try {
    const {
      superCatId,
      catId,
      subCatId,
      collectionId,
      brandId, // can be single or multiple
    } = query;

    /* ---------- BASE PRODUCT FILTER ---------- */
    const where = { status: true };

    if (superCatId) where.superCatId = superCatId;
    if (catId) where.catId = catId;
    if (subCatId) where.subCatId = subCatId;

    /* ---------- INCLUDE (COLLECTION) ---------- */
    const include = [];

    if (collectionId) {
      include.push({
        model: productCollection,
        as: "collections",
        attributes: [],
        where: { id: collectionId },
        through: { attributes: [] },
        required: true,
      });
    }

    /* ---------- FETCH ELIGIBLE PRODUCTS ---------- */
    const productRows = await products.findAll({
      where,
      include,
      attributes: ["id", "brandId"],
      raw: true,
    });

    if (!productRows.length) {
      return successResponse(statusCode.SUCCESS.OK, "Success!", {
        brands: [],
        colors: [],
        sizes: [],
      });
    }

    const allProductIds = [...new Set(productRows.map((p) => p.id))];

    /* ---------- BRAND IDS FOR METADATA (IGNORE FILTER) ---------- */
    const brandIds = [
      ...new Set(
        productRows
          .map((p) => p.brandId)
          .filter((id) => id !== null && id !== undefined),
      ),
    ];

    let brandsList = [];
    if (brandIds.length) {
      brandsList = await brands.findAll({
        where: { id: { [Op.in]: brandIds } },
        attributes: ["id", "name"],
        order: [["name", "ASC"]],
      });
    }

    /* ---------- NORMALIZE brandId FILTER (SINGLE / MULTI) ---------- */
    const brandIdsFilter = brandId
      ? Array.isArray(brandId)
        ? brandId.map(String)
        : String(brandId)
            .split(",")
            .map((id) => id.trim())
      : [];

    /* ---------- PRODUCT IDS FOR VARIANTS ---------- */
    let variantProductIds = allProductIds;

    if (brandIdsFilter.length) {
      variantProductIds = productRows
        .filter((p) => brandIdsFilter.includes(String(p.brandId)))
        .map((p) => p.id);
    }

    if (!variantProductIds.length) {
      return successResponse(statusCode.SUCCESS.OK, "Success!", {
        brands: brandsList,
        colors: [],
        sizes: [],
      });
    }

    /* ---------- VARIANTS → COLORS & SIZES ---------- */
    const variants = await productVariants.findAll({
      where: { productId: { [Op.in]: variantProductIds } },
      attributes: ["selectedOptions"],
      raw: true,
    });

    const colorsSet = new Set();
    const sizesSet = new Set();

    variants.forEach((v) => {
      let options = v.selectedOptions;
      if (!options) return;

      if (typeof options === "string") {
        try {
          options = JSON.parse(options);
        } catch {
          return;
        }
      }

      if (!Array.isArray(options)) options = [options];

      options.forEach((opt) => {
        if (!opt?.name || !opt?.value) return;

        const name = opt.name.toLowerCase();
        const value = opt.value.toLowerCase();

        if (name === "color") colorsSet.add(value);
        if (name === "size") sizesSet.add(value);
      });
    });

    return successResponse(statusCode.SUCCESS.OK, "Success!", {
      brands: brandsList,
      colors: [...colorsSet],
      sizes: [...sizesSet],
    });
  } catch (err) {
    return rejectResponse(
      statusCode.SERVER_ERROR.INTERNAL_SERVER_ERROR,
      err.message,
    );
  }
};

module.exports = {
  getProductsUser,
  getProductByIdUser,
  updateProductUser,
  syncProductsUser,
  getSizeChartsUser,
  addSizeChartUser,
  updateSizeChartUser,
  deleteSizeChartUser,
  getSizeChartByIdUser,
  updateProductStatusUser,
  deleteProductUser,
  onboardProductUser,
  updateProductVariantUser,
  deleteProductVariantUser,
  productSuggestionUser,
  getBrandProductsUser,
  viewProductVariantsUser,
  filterProductsUser,
  fetchSizeChartUser,
  filterMetadataUser,
};
