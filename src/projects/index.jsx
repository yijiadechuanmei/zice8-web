/* eslint-disable react-refresh/only-export-components */
import { lazy } from 'react'
import { normalizeAppointmentActivityKey } from './appointment/appointmentSkins'

const PhaseQuizLotteryProject = lazy(() => import('./phase-quiz-lottery/index.jsx'))
const BrochureQuizLotteryProject = lazy(() => import('./brochure-quiz-lottery/index.jsx'))
const ArtistCallLotteryProject = lazy(() => import('./artist-call-lottery/index.jsx'))
const SongWishLotteryProject = lazy(() => import('./song-wish-lottery/index.jsx'))
const MaterialRegistrationProject = lazy(() => import('./material-registration/index.jsx'))
const AudioDebugProject = lazy(() => import('./audio-debug/index.jsx'))
const AntiFraudBoardGameProject = lazy(() => import('./anti-fraud-board-game/index.jsx'))
const TufeCampusOpenDayProject = lazy(() => import('./tufe-campus-open-day/index.jsx'))
const Xiwuqi99RoadNightProject = lazy(() => import('./xiwuqi-99-road-night/index.jsx'))
const ZhumaoDianqianProject = lazy(() => import('./zhumao-dianqian/index.jsx'))
const LatexAllergyRiskTestProject = lazy(() => import('./latex-allergy-risk-test/index.jsx'))
const BorderTownRoleTestProject = lazy(() => import('./border-town-role-test/index.jsx'))
const FeatureChallengeProject = lazy(() => import('./feature-challenge/index.jsx'))
const LongMarchStudyProject = lazy(() => import('./long-march-study/index.jsx'))
const QuizProject = lazy(() => import('./quiz/index.jsx'))
const AppointmentProject = lazy(() => import('./appointment/index.jsx'))
const PdfPreviewProject = lazy(() => import('./pdf-preview/index.jsx'))
const PaymentTransferTestProject = lazy(() => import('./payment-transfer-test/index.jsx'))
const NanhaiInspectionChallengeProject = lazy(() => import('./nanhai-inspection-challenge/index.jsx'))
const NanshaOpenMicProject = lazy(() => import('./nansha-open-mic/index.jsx'))
const TargetedTherapyQuizProject = lazy(() => import('./targeted-therapy-quiz/index.jsx'))
const ChakraAssessmentProject = lazy(() => import('./chakra-assessment/index.jsx'))
const LongwenBeerQuizProject = lazy(() => import('./longwen-beer-quiz/index.jsx'))
const BocTianjinBranchProject = lazy(() => import('./boc-tianjin-branch/index.jsx'))
const RiderSafetySurveyProject = lazy(() => import('./rider-safety-survey/index.jsx'))
const QualityMonthProject = lazy(() => import('./quality-month/index.jsx'))
const NovoQualityMonthProject = lazy(() => import('./novo-quality-month/index.jsx'))
const LvyuanFruitfulGamesProject = lazy(() => import('./lvyuan-fruitful-games/index.jsx'))
const SilkRoadShoppingListProject = lazy(() => import('./silk-road-shopping-list/index.jsx'))
const SilkRoadShoppingListCopyProject = lazy(() => import('./silk-road-shopping-list-2026-2/index.jsx'))
const XiangyuGlobalTreasureProject = lazy(() => import('./xiangyu-global-treasure/index.jsx'))
const FifteenthFiveICanProject = lazy(() => import('./fifteenth-five-i-can/index.jsx'))
const LuckyDrawProject = lazy(() => import('./lucky-draw/index.jsx'))
const MaotaiCCreateFunProject = lazy(() => import('./maotai-c-create-fun/index.jsx'))
const TianfuNewDistrictReadingProject = lazy(() => import('./tianfu-new-district-reading/index.jsx'))
const FraudQuizProject = lazy(() => import('./fraud-quiz/index.jsx'))
const PinganGoodDriverProject = lazy(() => import('./pingan-good-driver/index.jsx'))
const PinganFamilyProject = lazy(() => import('./pingan-family/index.jsx'))
const TreeholeProject = lazy(() => import('./treehole/index.jsx'))
const TrafficQuizProject = lazy(() => import('./traffic-quiz/index.jsx'))
const EquipmentVisitProject = lazy(() => import('./equipment-visit/index.jsx'))
const EventInviteProject = lazy(() => import('./event-invite/index.jsx'))

const WinterMeetProject = lazy(() => import('./winter-meet/index.jsx'))
const PhotoScreenProject = lazy(() => import('./photo-screen/index.jsx'))
const LiubaiAssessmentProject = lazy(() => import('./liubai-assessment/index.jsx'))
const TripBookProject = lazy(() => import('./trip-book/index.jsx'))

const activityTypeProjects = {
  tech_rate: lazy(() => import('./tech-rate/index.jsx')),
  trip_book: TripBookProject,
  flower_quiz: lazy(() => import('./flower-quiz/index.jsx')),
  shide: lazy(() => import('./shide/index.jsx')),
  swap_poll: lazy(() => import("./swap-poll/index.jsx")),
  winter_meet: WinterMeetProject,
  treehole: TreeholeProject,
  liubai_assessment: LiubaiAssessmentProject,
  photo_screen_demo_20261010: PhotoScreenProject,
  cybersecurity_knowledge_challenge: lazy(() => import('./cybersecurity-knowledge-challenge/index.jsx')),
  payment_transfer_test: PaymentTransferTestProject,
  artist_call_lottery: ArtistCallLotteryProject,
  'artist-call-lottery': ArtistCallLotteryProject,
  song_wish_lottery: SongWishLotteryProject,
  nanhai_inspection_challenge: NanhaiInspectionChallengeProject,
  'song-wish-lottery': SongWishLotteryProject,
  nansha_open_mic: NanshaOpenMicProject,
  chakra_assessment: ChakraAssessmentProject,
  longwen_beer_quiz: LongwenBeerQuizProject,
  boc_tianjin_branch: BocTianjinBranchProject,
  rider_safety_survey: RiderSafetySurveyProject,
  otsuka_quality_month_quiz: QualityMonthProject,
  novo_quality_month: NovoQualityMonthProject,
  lvyuan_consumer_game_collection: LvyuanFruitfulGamesProject,
  silk_road_shopping_list: SilkRoadShoppingListProject,
  xiangyu_global_treasure: XiangyuGlobalTreasureProject,
  fifteenth_five_i_can: FifteenthFiveICanProject,
  lucky_draw_20260920: LuckyDrawProject,
  maotai_c_create_fun_20260923: MaotaiCCreateFunProject,
  tianfu_new_district_reading_20260927: TianfuNewDistrictReadingProject,
  fzqa: FraudQuizProject,
  safe_driver_quiz_lottery: PinganGoodDriverProject,
  pfh: PinganFamilyProject,
  jtqa: TrafficQuizProject,
  equipment_visit: EquipmentVisitProject,
  event_invite: EventInviteProject,
}

function ActivityTypeProject({ routeParams }) {
  const activityType = String(routeParams?.activityType || '').toLowerCase()
  const activityKey = String(routeParams?.activityKey || '').toLowerCase()
  const ProjectComponent = activityType === 'silk_road_shopping_list'
    && activityKey === 'millennium_silk_road_shopping_list_2026_2'
    ? SilkRoadShoppingListCopyProject
    : activityTypeProjects[activityType]
  if (!ProjectComponent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
        <div className="rounded-2xl bg-white/10 px-8 py-6 text-center">
          <h1 className="text-3xl font-bold text-white">项目不存在</h1>
          <p className="mt-3 text-sm text-slate-300">请检查访问路径</p>
        </div>
      </div>
    )
  }
  return <ProjectComponent routeParams={routeParams} />
}

export const projectRoutes = [
  {
    path: '/trip_book/:activityKey/books/:bookId',
    Component: TripBookProject,
    activityGate: true,
  },
  {
    path: '/trip_book/:activityKey/brochures',
    Component: TripBookProject,
    activityGate: true,
  },
  {
    path: '/winter_meet/:activityKey',
    Component: WinterMeetProject,
  },
  {
    path: '/winter_meet/:activityKey/gallery',
    Component: WinterMeetProject,
  },
  {
    path: '/photo_screen_demo_20261010/:activityKey/screen',
    Component: PhotoScreenProject,
    activityGate: true,
  },
  {
    path: '/fifteenth_five_i_can/:activityKey',
    Component: FifteenthFiveICanProject,
    activityGate: true,
  },
  {
    path: '/quality-month/:activityKey',
    Component: QualityMonthProject,
    activityGate: true,
  },
  {
    path: '/novo-quality-month/:activityKey',
    Component: NovoQualityMonthProject,
    activityGate: true,
  },
  {
    path: '/rider_safety_survey/:activityKey',
    Component: RiderSafetySurveyProject,
  },
  {
    path: '/rider-safety-survey/:activityKey',
    Component: RiderSafetySurveyProject,
  },
  {
    path: '/longwen-beer-quiz/:activityKey',
    Component: LongwenBeerQuizProject,
    activityGate: true,
  },
  {
    path: '/longwen_beer_quiz/:activityKey',
    Component: LongwenBeerQuizProject,
    activityGate: true,
  },
  {
    path: '/chakra_assessment/:activityKey',
    Component: ChakraAssessmentProject,
  },
  {
    path: '/targeted-therapy-quiz/:activityKey',
    Component: TargetedTherapyQuizProject,
    activityGate: true,
  },
  {
    path: '/targeted_therapy_quiz/:activityKey',
    Component: TargetedTherapyQuizProject,
    activityGate: true,
  },
  // 兼容已流出的早期幸福南海连字符链接；Admin 统一使用 /{type}/{key}。
  {
    path: '/nanhai-inspection-challenge/:activityKey',
    Component: NanhaiInspectionChallengeProject,
    activityGate: true,
  },
  {
    path: '/pdf/:activityKey',
    Component: PdfPreviewProject,
    activityGate: true,
  },
  {
    path: '/feature-challenge/:activityKey',
    Component: FeatureChallengeProject,
    activityGate: true,
  },
  {
    path: '/feature_challenge/:activityKey',
    Component: FeatureChallengeProject,
    activityGate: true,
  },
  {
    path: '/border-town-role-test/:activityKey',
    Component: BorderTownRoleTestProject,
    activityGate: true,
  },
  {
    path: '/border_town_role_test/:activityKey',
    Component: BorderTownRoleTestProject,
    activityGate: true,
  },
  {
    path: '/long_march_study/:activityKey',
    Component: LongMarchStudyProject,
    activityGate: true,
  },
  {
    path: '/long-march-study/:activityKey',
    Component: LongMarchStudyProject,
    activityGate: true,
  },
  {
    path: '/latex-allergy-risk-test/:activityKey',
    Component: LatexAllergyRiskTestProject,
    activityGate: true,
  },
  {
    path: '/latex_allergy_risk_test/:activityKey',
    Component: LatexAllergyRiskTestProject,
    activityGate: true,
  },
  {
    path: '/xiwuqi-99-road-night/:activityKey',
    Component: Xiwuqi99RoadNightProject,
    activityGate: true,
  },
  {
    path: '/xiwuqi_99_road_night/:activityKey',
    Component: Xiwuqi99RoadNightProject,
    activityGate: true,
  },
  {
    path: '/zhumao-dianqian/:activityKey',
    Component: ZhumaoDianqianProject,
    activityGate: true,
  },
  {
    path: '/zhumao_dianqian/:activityKey',
    Component: ZhumaoDianqianProject,
    activityGate: true,
  },
  {
    path: '/phase-quiz-lottery/:activityKey',
    Component: PhaseQuizLotteryProject,
    activityGate: true,
  },
  {
    path: '/brochure-quiz-lottery/:activityKey',
    Component: BrochureQuizLotteryProject,
    activityGate: true,
  },
  {
    path: '/brochure_quiz_lottery/:activityKey',
    Component: BrochureQuizLotteryProject,
    activityGate: true,
  },
  {
    path: '/artist-call-lottery/:activityKey',
    Component: ArtistCallLotteryProject,
    activityGate: true,
  },
  {
    path: '/artist_call_lottery/:activityKey',
    Component: ArtistCallLotteryProject,
    activityGate: true,
  },
  {
    path: '/song-wish-lottery/:activityKey',
    Component: SongWishLotteryProject,
    activityGate: true,
  },
  {
    path: '/song_wish_lottery/:activityKey',
    Component: SongWishLotteryProject,
    activityGate: true,
  },
  {
    path: '/anti-fraud-board-game/:activityKey',
    Component: AntiFraudBoardGameProject,
    activityGate: true,
  },
  {
    path: '/anti_fraud_board_game/:activityKey',
    Component: AntiFraudBoardGameProject,
    activityGate: true,
  },
  {
    path: '/tufe-campus-open-day/:activityKey',
    Component: TufeCampusOpenDayProject,
    activityGate: true,
  },
  {
    path: '/tufe_campus_open_day/:activityKey',
    Component: TufeCampusOpenDayProject,
    activityGate: true,
  },
  {
    path: '/phase-quiz-lottery/:activityKey/:page',
    Component: PhaseQuizLotteryProject,
    activityGate: true,
  },
  {
    path: '/appointment/:activityKey',
    Component: AppointmentProject,
    activityGate: true,
    normalizeActivityKey: normalizeAppointmentActivityKey,
  },
  {
    path: '/appointment_visit/:activityKey',
    Component: AppointmentProject,
    activityGate: true,
    normalizeActivityKey: normalizeAppointmentActivityKey,
  },
  {
    path: '/material_review_registration/:activityKey',
    Component: MaterialRegistrationProject,
    activityGate: true,
    activityGateExcludedKeys: ['material_community_registration_20260620'],
  },
  {
    path: '/material-registration/:activityKey',
    Component: MaterialRegistrationProject,
    activityGate: true,
    activityGateExcludedKeys: ['material_community_registration_20260620'],
  },
  {
    path: '/tjrcb-pension-manual/:activityKey',
    Component: lazy(() => import('./tjrcb-pension-manual/index.jsx')),
    activityGate: true,
  },
  {
    path: '/tjrcb_pension_manual/:activityKey',
    Component: lazy(() => import('./tjrcb-pension-manual/index.jsx')),
    activityGate: true,
  },
  {
    path: '/tjrcb-pension-manual/:activityKey/debug',
    Component: AudioDebugProject,
  },
  {
    path: '/tjrcb_pension_manual/:activityKey/debug',
    Component: AudioDebugProject,
  },
  {
    path: '/audio-debug/:activityKey',
    Component: AudioDebugProject,
  },
  {
    path: '/video-rank',
    Component: lazy(() => import('./video-rank/index.jsx')),
    activityGate: true,
  },
  {
    path: '/quiz/:activityKey',
    Component: QuizProject,
    activityGate: true,
  },
  {
    path: '/quiz',
    Component: QuizProject,
    activityGate: true,
  },
  ...(import.meta.env.DEV ? [{
    path: '/jtqa/:activityKey/ui-preview',
    Component: lazy(() => import('./traffic-quiz/ScreenPreview.jsx')),
  }] : []),
  {
    path: '/jtqa/:activityKey/redeem',
    Component: lazy(() => import('./traffic-quiz/RedeemAdmin.jsx')),
  },
  {
    path: '/:activityType/:activityKey',
    Component: ActivityTypeProject,
    requiresMobileWechat: ({ activityType, activityKey }) =>
      activityType.toLowerCase() === 'flower_quiz' && activityKey.trim().toLowerCase() === 'hdly26',
    activityGate: true,
    activityGateExcludedKeys: ['lvyuan_fruitful_heart_2026'],
  },
  {
    path: '/admin',
    Component: lazy(() => import('./admin/index.jsx')),
  },
  {
    path: '/admin/tools/payment-test',
    Component: lazy(() => import('./admin/index.jsx')),
  },
]
