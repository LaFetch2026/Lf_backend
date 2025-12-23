const {
  createAnnouncementUser,
  getAllAnnouncementsUser,
  updateAnnouncementUser,
  deleteAnnouncementUser,
} = require("../services/announcementServices");

const createAnnouncement = async (req, res) => {
  try {
    const payload = req.body;
    const file = req.file;

    const result = await createAnnouncementUser(payload, file);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const getAllAnnouncements = async (req, res) => {
  try {
    const query = req.query;
    const result = await getAllAnnouncementsUser(query);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const payload = req.body;
    const file = req.file;
    const params = req.params;

    const result = await updateAnnouncementUser(params.id, payload, file);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const result = await deleteAnnouncementUser(req.params.id);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(err?.status).json(err);
  }
};

module.exports = {
  createAnnouncement,
  getAllAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
};
