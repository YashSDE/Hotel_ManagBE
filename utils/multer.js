import multer from 'multer';
import path from 'path';

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname));
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Not an image! Please upload an image."), false);
  }
};

export const uploadFiles = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
}).fields([
  { name: 'id_proof_front', maxCount: 1 },
  { name: 'id_proof_back', maxCount: 1 },
  { name: 'guest_photo', maxCount: 1 },
  { name: 'guest_partners[0][id_proof_front]', maxCount: 1 },
  { name: 'guest_partners[0][id_proof_back]', maxCount: 1 },
  { name: 'guest_partners[0][partner_photo]', maxCount: 1 },
  { name: 'guest_partners[1][id_proof_front]', maxCount: 1 },
  { name: 'guest_partners[1][id_proof_back]', maxCount: 1 },
  { name: 'guest_partners[1][partner_photo]', maxCount: 1 },
  { name: 'guest_partners[2][id_proof_front]', maxCount: 1 },
  { name: 'guest_partners[2][id_proof_back]', maxCount: 1 },
  { name: 'guest_partners[2][partner_photo]', maxCount: 1 },
  { name: 'guest_partners[3][id_proof_front]', maxCount: 1 },
  { name: 'guest_partners[3][id_proof_back]', maxCount: 1 },
  { name: 'guest_partners[3][partner_photo]', maxCount: 1 },
  { name: 'guest_partners[4][id_proof_front]', maxCount: 1 },
  { name: 'guest_partners[4][id_proof_back]', maxCount: 1 },
  { name: 'guest_partners[4][partner_photo]', maxCount: 1 }
]);
