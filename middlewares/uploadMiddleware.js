import multer, { diskStorage } from 'multer';
import { extname as _extname } from 'path';
import { existsSync, mkdirSync } from 'fs';

// Ensure the uploads directory exists
const uploadsDir = 'uploads';
if (!existsSync(uploadsDir)) {
  mkdirSync(uploadsDir);
}

// Configure storage for uploaded files
const storage = diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname.replace(/\[|\]/g, '_') + '-' + uniqueSuffix + _extname(file.originalname));
  },
});

// File filter to allow only image files
const fileFilter = (req, file, cb) => {
  const allowedFileTypes = /jpeg|jpg|png|gif/;
  const extname = allowedFileTypes.test(_extname(file.originalname).toLowerCase());
  const mimetype = allowedFileTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif)'));
  }
};

// Multer instance
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // Limit file size to 5MB
  fileFilter,
});

// Generate fields configuration for multiple partners
const generatePartnerFields = (maxPartners = 10) => {
  const fields = [
    { name: 'id_proof_front', maxCount: 1 },
    { name: 'id_proof_back', maxCount: 1 },
    { name: 'guest_photo', maxCount: 1 }
  ];

  // Add fields for each potential partner
  for (let i = 0; i < maxPartners; i++) {
    fields.push(
      { name: `guest_partners[${i}][id_proof_front]`, maxCount: 1 },
      { name: `guest_partners[${i}][id_proof_back]`, maxCount: 1 },
      { name: `guest_partners[${i}][partner_photo]`, maxCount: 1 }
    );
  }

  return fields;
};

// Export the configured middleware
export const uploadReservationFiles = upload.fields(generatePartnerFields());

// Keep these for other parts of the application
export const uploadSingle = upload.single.bind(upload);
export const uploadFields = upload.fields.bind(upload);
export const uploadAny = upload.any.bind(upload);


// import multer from 'multer';
// import path from 'path';

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => {
//     const uploadPath = path.resolve('./uploads');
//     cb(null, uploadPath);
//   },
//   filename: (req, file, cb) => {
//     cb(null, Date.now() + path.extname(file.originalname));
//   },
// });

// const fileFilter = (req, file, cb) => {
//   const allowedTypes =
//     /jpeg|jpg|png|gif|mp4|mov|avi|video\/mp4|video\/quicktime|video\/x-msvideo/;
//   const extname = allowedTypes.test(
//     path.extname(file.originalname).toLowerCase(),
//   );
//   const mimetype = allowedTypes.test(file.mimetype);

//   if (extname && mimetype) {
//     return cb(null, true);
//   } else {
//     return cb(new Error('Invalid file type'));
//   }
// };

// const upload = multer({
//   storage: storage,
//   fileFilter: fileFilter,
//   limits: { fileSize: 100 * 1024 * 1024 },
// });

// const uploadFiles = upload.fields([
//   { name: 'Category_Banner' },
//   { name: 'SubCategory_banner' },
//   { name: 'images' },
//   { name: 'videos' },
// ]);

// export { uploadFiles };
