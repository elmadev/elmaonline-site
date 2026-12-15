import express from 'express';
import { Team, Kuski } from '#data/models';
import { Op } from 'sequelize';
import { like, searchPageLimit, searchOffset } from '#utils/database';

const router = express.Router();

const getTeams = async () => {
  const data = await Team.findAll({ order: [['Team', 'ASC']] });
  return data;
};

const TeamsSearch = async (query, offset) => {
  const teams = await Team.findAll({
    where: { Team: { [Op.like]: `${like(query)}%` } },
    limit: searchPageLimit(offset),
    order: [['Team', 'ASC']],
    offset: searchOffset(offset),
  });
  return teams;
};

const GetMembers = async t => {
  const data = await Team.findOne({
    where: { Team: t },
    order: [[{ model: Kuski, as: 'Members' }, 'Kuski', 'ASC']],
    include: [
      {
        model: Kuski,
        as: 'Members',
        attributes: [
          'KuskiIndex',
          'Kuski',
          'TeamIndex',
          'Country',
          'RPlay',
          'RStartBattle',
          'RSpecialBattle',
          'RStartCup',
          'RStart24htt',
          'RStop',
          'RMultiPlay',
          'RChat',
          'RBan',
          'RMod',
          'RAdmin',
        ],
      },
    ],
  });
  return data;
};

router
  .get('/', async (req, res) => {
    const data = await getTeams();
    res.json(data);
  })
  .get('/search/:query/:offset', async (req, res) => {
    const teams = await TeamsSearch(req.params.query, req.params.offset);
    res.json(teams);
  })
  .get('/:Team', async (req, res) => {
    const data = await GetMembers(req.params.Team);
    res.json(data);
  });

export default router;
