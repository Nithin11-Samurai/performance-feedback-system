const express = require('express');
const router = express.Router();
const { param } = require('express-validator');

const exportController = require('../controllers/exportController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');

const userIdParamValidator = [param('userId').isUUID().withMessage('userId must be a valid UUID')];

router.use(authenticate);

router.get('/employee/:userId/pdf', userIdParamValidator, validate, exportController.exportEmployeePdf);
router.get('/employee/:userId/excel', userIdParamValidator, validate, exportController.exportEmployeeExcel);

module.exports = router;
