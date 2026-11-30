const HomepageIntro = require('../models/HomepageIntro');
const { handleError, parseId } = require('../utils/api');

function isNonNegativeInteger(value) {
    return value !== null &&
        value !== '' &&
        Number.isSafeInteger(Number(value)) &&
        Number(value) >= 0;
}

function toBool(value, fallback) {
    if (value === undefined) return fallback;
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false') return false;
    return null;
}

function validateTextFields(body, res) {
    for (const field of ['title', 'description']) {
        if (typeof body[field] !== 'string' || !body[field].trim()) {
            res.status(400).json({ message: `${field} is required` });
            return false;
        }
    }
    if (body.title.trim().length > 200) {
        res.status(400).json({ message: 'title must be at most 200 characters' });
        return false;
    }
    if (body.quote !== undefined && typeof body.quote !== 'string') {
        res.status(400).json({ message: 'quote must be a string' });
        return false;
    }
    if (typeof body.quote === 'string' && body.quote.trim().length > 300) {
        res.status(400).json({ message: 'quote must be at most 300 characters' });
        return false;
    }
    return true;
}

function orderByDisplay() {
    return [['urutan', 'ASC'], ['id', 'ASC']];
}

exports.getPublicIntros = async (_req, res) => {
    try {
        const intros = await HomepageIntro.findAll({
            where: { is_active: true },
            order: orderByDisplay(),
        });
        return res.status(200).json(intros);
    } catch (error) {
        return handleError(res, error);
    }
};

exports.getAdminIntros = async (_req, res) => {
    try {
        const intros = await HomepageIntro.findAll({ order: orderByDisplay() });
        return res.status(200).json(intros);
    } catch (error) {
        return handleError(res, error);
    }
};

exports.createIntro = async (req, res) => {
    try {
        const body = req.body || {};
        if (!validateTextFields(body, res)) return;

        const urutan = body.urutan === undefined
            ? (await HomepageIntro.max('urutan') ?? -1) + 1
            : Number(body.urutan);
        const isActive = toBool(body.is_active, true);
        if (!isNonNegativeInteger(urutan) || isActive === null) {
            return res.status(400).json({ message: 'urutan or is_active is invalid' });
        }

        const intro = await HomepageIntro.create({
            title: body.title.trim(),
            quote: body.quote?.trim() || null,
            description: body.description.trim(),
            image: req.file
                ? `/uploads/${req.file.filename}`
                : (body.image || '/image/intro.webp'),
            urutan,
            is_active: isActive,
        });
        return res.status(201).json(intro);
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateIntro = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id) return res.status(400).json({ message: 'id is invalid' });

        const intro = await HomepageIntro.findByPk(id);
        if (!intro) return res.status(404).json({ message: 'Intro not found' });

        const body = req.body || {};
        if (!validateTextFields(body, res)) return;
        const updates = {
            title: body.title.trim(),
            description: body.description.trim(),
            quote: body.quote?.trim() || null,
        };

        if (req.file) {
            updates.image = `/uploads/${req.file.filename}`;
        } else if (body.image !== undefined) {
            updates.image = typeof body.image === 'string' ? body.image.trim() || null : null;
        }
        if (body.urutan !== undefined) {
            if (!isNonNegativeInteger(body.urutan)) {
                return res.status(400).json({ message: 'urutan must be a non-negative integer' });
            }
            updates.urutan = Number(body.urutan);
        }
        if (body.is_active !== undefined) {
            updates.is_active = toBool(body.is_active);
            if (updates.is_active === null) {
                return res.status(400).json({ message: 'is_active must be a boolean' });
            }
        }

        await intro.update(updates);
        return res.status(200).json(intro);
    } catch (error) {
        return handleError(res, error);
    }
};

exports.deleteIntro = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id) return res.status(400).json({ message: 'id is invalid' });

        const intro = await HomepageIntro.findByPk(id);
        if (!intro) return res.status(404).json({ message: 'Intro not found' });
        if (await HomepageIntro.count() <= 1) {
            return res.status(409).json({ message: 'Minimal satu item INTRO harus tersedia' });
        }

        await intro.destroy();
        return res.status(200).json({ message: 'Intro deleted successfully' });
    } catch (error) {
        return handleError(res, error);
    }
};
