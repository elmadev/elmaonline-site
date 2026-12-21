import React, { useEffect, useState } from 'react';
import { useStoreState, useStoreActions } from 'easy-peasy';
import {
  Button as MuiButton,
  Backdrop,
  FormControlLabel,
  Checkbox,
  TextField,
  Typography,
  Chip,
  RadioGroup,
  Radio,
} from '@mui/material';
import { Row } from 'components/Containers';
import Time from 'components/Time';
import LocalTime from 'components/LocalTime';
import { Level } from 'components/Names';
import {
  PlayArrow,
  Share,
  HighlightOffOutlined as CloseIcon,
  FilterAlt,
  BackspaceOutlined,
} from '@mui/icons-material';
import styled from '@emotion/styled';
import config from 'config';
import { FixedSizeList as List } from 'react-window';
import {
  ListContainer,
  ListCell,
  ListRow,
  ListHeader,
  ListInput,
} from 'components/List';
import useElementSize from 'utils/useWindowSize';
import Link from 'components/Link';
import { nick, nickId } from 'utils/nick';
import Button from 'components/Buttons';
import { xor } from 'lodash';
import Preview from './Preview';
import useMediaQuery from '@mui/material/useMediaQuery';
import { downloadRec } from 'utils/misc';
import Feedback from 'components/Feedback';
import { getFinishedType } from 'utils/eol';

const TimesReplays = ({ KuskiIndex, collapse }) => {
  const [type, setType] = useState('timesAndReplays');
  const [feedback, setFeedback] = useState('');
  const [hover, setHover] = useState(0);
  const [replay, openReplay] = useState(null);
  const [replayIndex, setReplayIndex] = useState(0);
  const [share, setShare] = useState(null);
  const { search, kuski } = useStoreState(state => state.Kuski);
  const state = useStoreState(state => state.Kuski);
  const { getTagOptions } = useStoreActions(actions => actions.Upload);
  const { tagOptions } = useStoreState(state => state.Upload);
  const { shareTimeFile, setSearch } = useStoreActions(
    actions => actions.Kuski,
  );
  const actions = useStoreActions(actions => actions.Kuski);
  const windowSize = useElementSize();
  const listHeight = windowSize.height - 379 + (collapse ? 100 : 0);
  useEffect(() => {
    getTagOptions();
  }, []);

  useEffect(() => {
    fetch();
  }, [type, KuskiIndex]);

  const isMobile = useMediaQuery('(max-width: 1024px)');

  const fetch = newSearch => {
    if (actions[type]?.fetch) {
      actions[type].fetch({
        limit: 100,
        search: { ...search, ...newSearch },
        KuskiIndex,
      });
    }
  };

  const close = () => {
    openReplay(null);
    setReplayIndex(0);
  };

  const data = state[type]?.data || null;
  const loading = state[type]?.loading || false;
  const error = state[type]?.error || null;

  const nextReplay = () => {
    const next = replayIndex + 1;
    if (next >= data.length) {
      close();
      return;
    }
    if (!data[next].TimeFileData) {
      close();
      return;
    }
    openReplay(data[next]);
    setReplayIndex(next);
  };

  const previousReplay = () => {
    const prev = replayIndex - 1;
    if (prev < 0) {
      close();
      return;
    }
    if (!data[prev].TimeFileData) {
      close();
      return;
    }
    openReplay(data[prev]);
    setReplayIndex(prev);
  };

  const selectToShare = rec => {
    let unlisted = false;
    if (
      ['cpc'].indexOf(rec.LevelData?.LevelName?.substring(0, 3).toLowerCase()) >
      -1
    ) {
      unlisted = true;
    }
    setShare({
      time: rec,
      comment: '',
      hide: false,
      unlisted,
      tags: [],
    });
  };

  const shareReplay = async () => {
    const res = await shareTimeFile({
      ...share.time,
      Unlisted: share.unlisted,
      Hide: share.hide,
      Comment: share.comment,
      Tags: share.tags,
      search,
      KuskiIndex,
    });
    setShare(null);
    if (res.status === 401) {
      setFeedback(`You're not logged in or this is not your replay.`);
      return;
    }
    if (res.data?.error === 'duplicate') {
      setFeedback('Replay is already uploaded manually.');
      return;
    }
  };

  const replayUrl = time => {
    if (!time.TimeFileData) {
      return '';
    }
    const timeAsString = `${time.Time}`;
    const levName =
      time.LevelData.LevelName.substring(0, 6) === 'QWQUU0'
        ? time.LevelData.LevelName.substring(6, 8)
        : time.LevelData.LevelName.replace('#', '');
    const RecFileName = `${levName}${nick().substring(
      0,
      Math.min(15 - (levName.length + timeAsString.length), 4),
    )}${timeAsString}`;
    return `/r/${time.TimeFileData.UUID}/${RecFileName}`;
  };

  return (
    <>
      <ListContainer loading={loading} error={error}>
        <ListHeader>
          <ListCell width={120}>Level</ListCell>
          <ListCell width={120}>Time</ListCell>
          {type === 'runsAndReplays' ? (
            <>
              <ListCell width={250}>Driven</ListCell>
              <ListCell width={120}>FPS Limit</ListCell>
              <ListCell width={140}>Finish Type</ListCell>
              <ListCell width={193}>Replay</ListCell>
            </>
          ) : (
            <>
              <ListCell width={155}>Driven</ListCell>
              <ListCell width={155}></ListCell>
              <ListCell width={100}>FPS Limit</ListCell>
              <ListCell width={265}>Replay</ListCell>
            </>
          )}
          <ListCell>
            <RadioGroup
              aria-label="type"
              value={type}
              onChange={n => setType(n.target.value)}
              name="weeks"
              row
            >
              <FormControlLabel
                value="timesAndReplays"
                checked={type === 'timesAndReplays'}
                label="Finished times"
                control={<RadioThin size="small" />}
              />
              <FormControlLabel
                value="PRsAndReplays"
                checked={type === 'PRsAndReplays'}
                label="Only PRs"
                control={<RadioThin size="small" />}
              />
              {KuskiIndex === nickId() ? (
                <FormControlLabel
                  value="runsAndReplays"
                  checked={type === 'runsAndReplays'}
                  label="All runs"
                  control={<RadioThin size="small" />}
                />
              ) : null}
            </RadioGroup>
          </ListCell>
        </ListHeader>
        <ListRow>
          <ListInput
            label="Search level"
            title={
              type === 'runsAndReplays'
                ? 'Exact level file name'
                : 'Level file name or start of it'
            }
            value={search.level}
            onChange={value => setSearch({ field: 'level', value })}
            maxLength={11}
            onEnter={level => {
              if (level === '' || level.length > 1) {
                fetch({ ...search, level });
              }
            }}
          />
          <ListCell />
          {type === 'runsAndReplays' ? (
            <>
              <ListCell />
              <ListCell />
              <ListCell />
            </>
          ) : (
            <>
              <ListInput
                label="Driven on or after"
                date
                value={search.from}
                onChange={value => {
                  setSearch({ field: 'from', value });
                }}
              />
              <ListInput
                label="Driven on or before"
                date
                value={search.to}
                onChange={value => {
                  setSearch({ field: 'to', value });
                }}
              />
              <ListCell verticalAlign="middle">
                <FilterButtons>
                  <MuiButton
                    title="Apply date filter"
                    onClick={() => fetch({})}
                  >
                    <FilterAlt />
                  </MuiButton>
                  <MuiButton
                    title="Clear date filter"
                    onClick={() => {
                      setSearch({ field: 'from', value: '' });
                      setSearch({ field: 'to', value: '' });
                      fetch({ from: '', to: '' });
                    }}
                  >
                    <BackspaceOutlined />
                  </MuiButton>
                </FilterButtons>
              </ListCell>
            </>
          )}
          <ListCell />
          <ListCell />
        </ListRow>
      </ListContainer>
      {data?.length > 0 && (
        <ListContainer flex>
          <List
            height={!isNaN(listHeight) ? listHeight : 0}
            itemCount={data.length}
            itemSize={40}
          >
            {({ index, style }) => {
              const time = data[index];

              return (
                <div style={style} key={time.TimeIndex}>
                  <ListRow
                    onHover={hovering => {
                      if (hovering) {
                        setHover(time.TimeIndex);
                      } else {
                        setHover(0);
                      }
                    }}
                  >
                    <ListCell width={120} title={time.LevelData?.LongName}>
                      <Level
                        LevelIndex={time.LevelIndex}
                        LevelData={time.LevelData}
                      />
                    </ListCell>
                    <ListCell width={120}>
                      {type === 'runsAndReplays' && !time.Time ? (
                        '0,00'
                      ) : (
                        <Time time={time.Time} />
                      )}
                    </ListCell>
                    {type === 'runsAndReplays' ? (
                      <>
                        <ListCell width={250}>
                          <LocalTime
                            date={time.Driven}
                            format="eee d MMM yyyy HH:mm:ss"
                            parse="X"
                          />
                        </ListCell>
                        <ListCell width={120}>{time.FPSLimit || '-'}</ListCell>
                        <ListCell width={140}>
                          {getFinishedType(time.Finished)}
                        </ListCell>
                      </>
                    ) : (
                      <>
                        <ListCell width={300}>
                          <LocalTime
                            date={time.Driven}
                            format="eee d MMM yyyy HH:mm:ss"
                            parse="X"
                          />
                        </ListCell>
                        <ListCell width={10} />
                        <ListCell width={128}>{time.FPSLimit || '-'}</ListCell>
                      </>
                    )}

                    <ListCell>
                      {(isMobile || hover === time.TimeIndex) &&
                        time.TimeFileData && (
                          <>
                            <DownloadText
                              onClick={() =>
                                downloadRec(
                                  `${config.s3Url}time/${time.TimeFileData.UUID}-${time.TimeFileData.MD5}/${time.TimeIndex}.rec`,
                                  time?.LevelData?.LevelName,
                                  kuski?.Kuski,
                                  time?.Time,
                                )
                              }
                            >
                              Download
                            </DownloadText>
                            <MuiButton
                              title="View"
                              onClick={() => {
                                openReplay(time);
                                setReplayIndex(index);
                              }}
                            >
                              <PlayArrow />
                            </MuiButton>
                            {time.TimeFileData.Shared === 0 && (
                              <MuiButton
                                title="Share"
                                onClick={() => {
                                  selectToShare(time);
                                }}
                              >
                                <Share />
                              </MuiButton>
                            )}
                            {time.TimeFileData.Shared === 1 && (
                              <Link to={replayUrl(time)}>
                                <div>Go to replay page</div>
                              </Link>
                            )}
                          </>
                        )}
                    </ListCell>
                    <ListCell />
                  </ListRow>
                </div>
              );
            }}
          </List>
        </ListContainer>
      )}
      {replay && (
        <Preview
          previewRec={replay}
          setPreviewRec={() => close()}
          nextReplay={() => nextReplay()}
          previousReplay={() => previousReplay()}
          kuskiName={kuski?.Kuski}
        />
      )}
      {share && (
        <Backdrop open={true} style={{ zIndex: 100 }}>
          <Container>
            <Row jc="space-between">
              <div>
                Share <Time time={share.time.Time} /> in{' '}
                <Level
                  LevelIndex={share.time.LevelIndex}
                  LevelData={share.time.LevelData}
                />{' '}
                driven at{' '}
                <LocalTime
                  date={share.time.Driven}
                  format="eee d MMM yyyy HH:mm:ss"
                  parse="X"
                />
              </div>
              <Close onClick={() => setShare(null)} />
            </Row>
            <div>
              <TextField
                variant="standard"
                id="Description"
                multiline
                label="Description"
                value={share ? share.comment : ''}
                onChange={e => setShare({ ...share, comment: e.target.value })}
                margin="normal"
              />
            </div>
            <div>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={share ? share.unlisted : false}
                    onChange={() =>
                      setShare({ ...share, unlisted: !share.unlisted })
                    }
                    value="unlisted"
                    color="primary"
                    disabled={share ? share.hide : false}
                  />
                }
                label="Unlisted"
                title="Only you and people you share the link with can see it"
              />
            </div>
            <div>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={share ? share.hide : false}
                    onChange={() => setShare({ ...share, hide: !share.hide })}
                    value="hide"
                    color="primary"
                    disabled={share ? share.unlisted : false}
                  />
                }
                label="Silent upload"
                title="Not shown in latest replays, but still shown in search and level pages"
              />
            </div>
            <Typography color="textSecondary">Tags</Typography>
            <div>
              {tagOptions.map(option => {
                if (share.tags.includes(option)) {
                  return (
                    <Chip
                      label={option.Name}
                      onDelete={() =>
                        setShare({
                          ...share,
                          tags: xor(share.tags, [option]),
                        })
                      }
                      color="primary"
                      style={{ margin: 4 }}
                    />
                  );
                } else {
                  return (
                    <Chip
                      label={option.Name}
                      onClick={() =>
                        setShare({
                          ...share,
                          tags: xor(share.tags, [option]),
                        })
                      }
                      style={{ margin: 4 }}
                    />
                  );
                }
              })}
            </div>
            <Button margin="6px" onClick={() => shareReplay()}>
              Share
            </Button>
          </Container>
        </Backdrop>
      )}
      <Feedback
        open={feedback !== ''}
        text={feedback}
        type="error"
        close={() => setFeedback('')}
      />
    </>
  );
};

const Close = styled(CloseIcon)`
  cursor: pointer;
  color: ${p => p.theme.lightTextColor};

  :hover {
    color: red;
  }
`;

const DownloadText = styled.span`
  color: ${p => p.theme.linkColor};
  cursor: pointer;
  & :hover {
    color: ${p => p.theme.linkHover};
  }
`;

const Container = styled.div`
  background: ${p => p.theme.paperBackground};
  width: 50%;
  @media (max-width: 730px) {
    width: 100%;
  }
  padding: ${p => p.theme.padMedium};
`;

const RadioThin = styled(Radio)`
  && {
    padding-top: 0;
    padding-bottom: 0;
  }
`;

const FilterButtons = styled.div`
  display: flex;
`;

export default TimesReplays;
