
import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
    sendConnectionRequest,
    respondToConnectionRequest,
    cancelConnectionRequest,
    getConnectionRequests,
    getMyConnections
} from "../controllers/connectionController.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Send connection request
router.post("/request", sendConnectionRequest);

// Get received and sent requests
router.get("/requests", getConnectionRequests);

// Accept or reject request
router.patch("/request/:requestId", respondToConnectionRequest);

// Cancel sent request
router.delete("/request/:requestId", cancelConnectionRequest);

// Get accepted connections
router.get("/my", getMyConnections);

export default router;
