const getHealth = (req, res) => {
    res.json({
        status: "ok",
        service: "meddent-benefits-backend",
    });
};

module.exports = { getHealth };