// Every UI string of the app, in French. A plain object: no i18n library, one language.
// Components and composables import from here instead of writing text inline.
import { periodLabel } from '@/domain/periodId'

const frList = new Intl.ListFormat('fr', { type: 'conjunction' })

export const fr = {
  signIn: {
    title: 'Connexion',
    button: 'Se connecter avec GitHub',
    buttonPending: 'Connexion en cours...',
    errors: {
      'not-allowed': "Ce compte GitHub n'est pas autorisé à utiliser l'application.",
      failed: 'La connexion à GitHub a échoué. Merci de réessayer.',
    },
  },
  misconfigured: {
    message:
      "L'application n'est pas configurée correctement. Consultez les journaux des fonctions Netlify.",
    netlifyLink: 'Ouvrir Netlify',
    // Added to the sentence above when the data repo or branch is well-formed but wrong (#104).
    repo: "Le dépôt de données est introuvable, ou votre compte GitHub n'y a pas accès. Vérifiez la variable DATA_REPO dans Netlify.",
    branch: 'La branche de données est introuvable. Vérifiez la variable DATA_BRANCH dans Netlify.',
  },
  notFound: {
    page: 'Page introuvable.',
    backToPeriods: 'Retour à la liste des périodes',
  },
  updatePwa: {
    message: 'Nouvelle version disponible. Vos modifications en attente sont conservées.',
    reload: 'Recharger',
  },
  installApp: {
    message:
      "Installez l'application sur cet appareil pour l'ouvrir plus vite et l'utiliser hors ligne.",
    install: 'Installer',
    storageUnavailable: 'Votre navigateur ne permet pas de stockage temporaire',
    installed: "L'application est installée. Chaque page visitée sera disponible hors ligne.",
  },
  toast: {
    close: 'Fermer',
    saveFailed:
      "Vos modifications n'ont pas pu être enregistrées. Elles sont gardées sur cet appareil.",
  },
  shell: {
    appName: 'Factures Locataire Simplifiées',
    signOut: 'Se déconnecter',
    footer: {
      version: (tag: string) => `Version ${tag}`,
      latest: 'latest',
      poweredBy: 'Propulsé par',
      and: 'et',
    },
    themeMode: {
      system: 'Thème : suivre le système. Passer au thème clair.',
      light: 'Thème : clair. Passer au thème sombre.',
      dark: 'Thème : sombre. Passer au thème du système.',
    },
    pending: (count: number) => {
      if (count === 0) return 'Aucune modification en attente'
      return `${count} modification${count > 1 ? 's' : ''} en attente`
    },
    syncState: {
      idle: 'Tout est enregistré',
      saving: 'Enregistrement…',
      offline: 'Hors ligne',
      error: "Échec de l'enregistrement",
    },
    syncDetail: {
      idle: 'Vos modifications sont sur GitHub.',
      saving: 'Ne fermez pas la page.',
      offline:
        'Vos modifications sont enregistrées dans votre navigateur et partiront au retour du réseau.',
      error: 'Vos modifications sont enregistrées dans votre navigateur. Nouvel essai automatique.',
    },
  },
  periods: {
    title: 'Périodes',
    status: { draft: 'Brouillon', ongoing: 'En cours', ending: 'En clôture', closed: 'Clôturée' },
    months: (count: number) => `${count} / 12 mois`,
    warnings: (count: number) => `${count} avertissement${count > 1 ? 's' : ''}`,
    balanceUnknown: 'Solde : —',
    balanceProvisional: 'provisoire',
    balanceFinal: 'final',
    noStatus: 'Aucun statut',
    loading: 'Chargement des périodes…',
    empty: 'Aucune période pour le moment.',
    retry: 'Réessayer',
    error: 'Impossible de charger les périodes. Merci de réessayer.',
    newPeriod: {
      button: 'Nouvelle période',
      refused:
        "La période précédente n'a pas encore de douzième mois (estimé ou relevé) : impossible de créer la suivante.",
      unknown:
        'La période précédente est introuvable : impossible de vérifier si une nouvelle période peut être créée.',
      overlap:
        'La date de début précède la fin de la période précédente : les deux périodes se chevaucheraient.',
      upgrade:
        "Des périodes sont dans un ancien format : mettez-les à jour depuis la page /upgrade avant d'en créer une nouvelle.",
      tenantName: 'Nom du locataire',
      landlordName: 'Nom du bailleur',
      monthlyTenantBillAdvance: 'Acompte mensuel de la facture du locataire (€)',
      heatPumpInvoiceEstimate: 'Estimation annuelle de la facture de la pompe à chaleur (€)',
      startDate: 'Date de début',
      create: 'Créer',
      cancel: 'Annuler',
      checking: 'Vérification si une période peut être créée...',
      prefillUnavailable: 'Acompte suggéré indisponible : la période précédente est incomplète.',
      invalid: {
        tenantName: 'Le nom du locataire est obligatoire.',
        monthlyTenantBillAdvance: "L'acompte mensuel doit être supérieur à 0.",
        heatPumpInvoiceEstimate: "L'estimation de la pompe à chaleur doit être de 0 ou plus.",
        startDate: 'La date de début doit être une date valide.',
      },
      exists: (id: string) =>
        `La période ${periodLabel(id)} existe déjà : elle est laissée inchangée.`,
      failed: 'Impossible de créer la période. Merci de réessayer.',
    },
  },
  period: {
    loading: 'Chargement de la période…',
    notFound: (id: string) => `La période ${periodLabel(id)} est introuvable.`,
    back: 'Retour',
    retry: 'Réessayer',
    error: 'Impossible de charger la période. Merci de réessayer.',
    readOnlyNotice:
      "Cette période est ouverte en lecture seule : l'application ne la modifiera jamais.",
    settlement: {
      link: 'Consulter la situation comptable',
      title: 'Situation comptable',
      toForm: 'Saisie du mois',
      provisional: 'provisoire',
      provisionalWarning: 'Valeur provisoire, car les saisies du mois sont incomplètes.',
      estimated: 'Régularisation estimée',
      final: (date: string) => `définitive, clôturée le ${date}`,
      twelfthMonthBanner:
        "Le décompte définitif viendra environ un mois après le dernier relevé, avec les factures d'eau. Prévenez le locataire.",
      advancesReceived: 'Acomptes reçus',
      totalTenantShares: 'Total des parts du locataire',
      balance: 'Solde',
      tenantOwes: (amount: string) => `Le locataire doit au bailleur ${amount}`,
      landlordOwes: (amount: string) => `Le bailleur doit au locataire ${amount}`,
      nextAdvance: 'Prochain acompte mensuel',
      nextAdvanceAverage: (average: string) => `moyenne exacte : ${average}`,
      total: 'Total',
      print: 'Imprimer en PDF',
    },
    print: {
      button: 'Imprimer',
      back: 'Retour à la situation comptable',
      title: 'Bilan de consommation et charges',
      // The saved PDF takes this title as its file name: no slash.
      documentTitle: (period: string) =>
        `Bilan de consommation et charges - ${periodLabel(period).replaceAll('/', '-')}`,
      from: 'Du',
      to: 'Au',
      tenant: 'Locataire',
      watermarkProvisional: 'PROVISOIRE',
      watermarkEstimated: 'ESTIMÉ',
      details: 'Note : détails disponibles sur demande.',
      landlordSignature: 'Le bailleur',
      tenantSignature: 'Le locataire',
      paymentMethod: 'Moyen de paiement',
      paid: 'Payé',
      signatureFile: 'Signature du bailleur',
      signatureAlt: 'Signature du bailleur',
      signatureError: "Ce fichier n'est pas une image lisible : la signature n'est pas ajoutée.",
      landlordMissing: "Le nom du bailleur n'est pas renseigné : la lettre l'imprimera vide.",
      landlordMissingLink: 'Le renseigner dans les paramètres de la période',
      datesMissing:
        "La période n'a pas de date de début ou de fin : la ligne « Du / Au » n'est pas imprimée.",
      photosTitle: 'Relevés',
      meterLabel: {
        electricity: 'Électricité',
        'softened-water': 'Eau adoucie',
        'non-softened-water': 'Eau non adoucie',
      },
      meterInput: {
        electricity: 'Compteur électrique',
        'softened-water': "Compteur d'eau adoucie",
        'non-softened-water': "Compteur d'eau non adoucie",
      },
      meterPhotoAlt: (label: string) => `Relevé du compteur : ${label}`,
      photosOffline: 'Hors connexion : les photos des compteurs ne peuvent pas être envoyées.',
      photoError: (label: string) => `La photo « ${label} » n'a pas pu être enregistrée.`,
      placeAndDate: 'Le ................................, à ................................',
    },
    upgradeLink: 'Mettre à jour la période',
    closedNotice: (date: string) => `Période clôturée le ${date}, en lecture seule.`,
    closeChecks: {
      title: 'Conditions de clôture',
      yes: 'Oui',
      no: 'Non',
      notClosed: "La période n'est pas déjà clôturée",
      twelveMonths: 'La période compte douze mois',
      allComplete: 'Chaque mois est complet',
      noneEstimated: "Aucun mois n'est estimé",
      notReadOnly: "La période n'est pas en lecture seule",
    },
    close: {
      button: 'Clôturer la période',
      title: 'Clôturer la période ?',
      noAdvance: "Mois dont l'avance sur la facture du locataire est à 0 :",
      billsReceived: "Les factures d'eau de la période ont-elles été reçues et saisies ?",
      irreversible:
        'Cette action est irréversible : une période clôturée ne peut jamais être rouverte.',
      confirm: 'Clôturer',
      cancel: 'Annuler',
      failed: 'Impossible de clôturer la période. Merci de réessayer.',
    },
    localCopy: "L'application présente les données sauvegardées sur votre appareil.",
    refresh: {
      button: 'Rafraîchir',
      refreshing: 'Rafraîchissement…',
      upToDate: 'La période est à jour.',
      updated: "La période a été mise à jour avec les modifications de l'autre appareil.",
      failed: 'Impossible de rafraîchir la période. Merci de réessayer.',
    },
    settings: {
      title: 'Paramètres de la période',
      landlordName: 'Nom du bailleur',
      monthlyTenantBillAdvance: 'Acompte mensuel de la facture du locataire (€)',
      invalid: "L'acompte mensuel doit être supérieur à 0.",
    },
    initializeMonth: {
      button: 'Initialiser le mois suivant',
      incomplete: 'Complétez le dernier mois pour initialiser le suivant.',
      failed: "Impossible de lire la période précédente pour l'estimation. Merci de réessayer.",
    },
    month: {
      title: 'Saisie du mois',
      picker: 'Mois',
      toTable: 'Voir le tableau de la période',
      notFound: 'Ce mois ne fait pas partie de la période.',
      backToPeriod: 'Retour à la période',
      invalid: 'Valeur invalide, elle ne sera pas enregistrée.',
      firstStartDateLocked:
        'La date de début du premier mois ne peut pas être modifiée : elle fait partie du nom de la période.',
      sectionComplete: 'Section complète',
      sectionWarning: 'Section avec un avertissement',
      estimatedNotice:
        'Ce mois contient des valeurs estimées, marquées ⌛ dans les sections ci-dessous. Faites défiler la page pour saisir chaque valeur réelle ou confirmer son estimation.',
      sectionEstimated: 'Section avec des valeurs estimées',
      suggestAdvance: 'Confirmer le paiement de {amount}',
    },
    estimated: {
      badge: 'Estimé',
      enterReal: 'Saisissez la valeur réelle ou',
      staleCleared: "Les index estimés du tarif qui n'est plus utilisé ont été supprimés.",
      confirm: 'Confirmer',
    },
    applyDialog: {
      inherited: 'Appliquer « {line} » = {value} à tous les mois suivants ?',
      index: "Définir l'index précédent du mois suivant à {value} ?",
      startDate: 'Définir la date de début du mois suivant à {value} ?',
      yes: 'Oui',
      no: 'Non',
    },
    table: {
      label: 'Ligne',
      empty: '—',
      total: 'Total annuel',
      keyboardHint: '💡 Naviguez dans le tableau avec les touches fléchées.',
      editedAfterClose: 'Modifié après la clôture de la période',
      warnings: {
        indexBelowPrevious: "L'index est inférieur à l'index précédent",
        endBeforeStart: 'La date de fin précède la date de début',
        startNotPreviousEnd: 'La date de début diffère de la date de fin du mois précédent',
      },
      sections: {
        common: 'Commun',
        waterConsumption: "Consommation d'eau",
        waterTreatment: "Traitement de l'eau",
        waterSoftener: "Adoucisseur d'eau",
        electricity: 'Électricité',
        internet: 'Internet',
        heatPumpMaintenance: 'Entretien de la pompe à chaleur',
      },
      values: { base: 'Base', hchp: 'HC/HP', day: 'Par jour', month: 'Par mois' },
      lines: {
        'common.startDate': 'Du',
        'common.endDate': 'Au',
        'common.landlordOccupants': 'Occupants bailleur',
        'common.tenantOccupants': 'Occupants locataire',
        'common.tenantBillAdvance': 'Avance sur charges reçue',
        'waterConsumption.mainMeterPrevious': 'Compteur général, index précédent (L)',
        'waterConsumption.mainMeter': 'Compteur général, index actuel (L)',
        'waterConsumption.deltaMain': 'Compteur général, consommation (m³)',
        'waterConsumption.studioUnsoftenedMeterPrevious': 'Studio non adoucie, index précédent (L)',
        'waterConsumption.studioUnsoftenedMeter': 'Studio non adoucie, index actuel (L)',
        'waterConsumption.deltaStudioUnsoftened': 'Studio non adoucie, consommation (m³)',
        'waterConsumption.studioSoftenedMeterPrevious': 'Studio adoucie, index précédent (L)',
        'waterConsumption.studioSoftenedMeter': 'Studio adoucie, index actuel (L)',
        'waterConsumption.deltaStudioSoftened': 'Studio adoucie, consommation (m³)',
        'waterConsumption.pricePerM3': 'Prix au m³',
        'waterConsumption.resourceWithdrawalFee': 'Prélèvement sur la ressource',
        'waterConsumption.drinkingWaterFee': "Pollution de l'eau potable",
        'waterConsumption.networkPerformanceFee': 'Performance du réseau',
        'waterConsumption.subscription': 'Abonnement',
        'waterConsumption.vat': 'TVA',
        'waterConsumption.landlordShare': 'Part bailleur',
        'waterConsumption.tenantShare': 'Part locataire',
        'waterConsumption.bill': 'Facture',
        'waterTreatment.monthlySubscriptionDistributor': 'Abonnement collecte, distributeur',
        'waterTreatment.monthlySubscriptionCommunity': 'Abonnement collecte, collectivité',
        'waterTreatment.collectionConsumptionDistributor': 'Collecte au m³, distributeur',
        'waterTreatment.collectionConsumptionCommunity': 'Collecte au m³, collectivité',
        'waterTreatment.sanitationPerformance': "Performance de l'assainissement",
        'waterTreatment.vat': 'TVA',
        'waterTreatment.landlordShare': 'Part bailleur',
        'waterTreatment.tenantShare': 'Part locataire',
        'waterTreatment.bill': 'Facture',
        'waterSoftener.description': 'Description',
        'waterSoftener.quantity': 'Quantité',
        'waterSoftener.unitPrice': 'Prix unitaire',
        'waterSoftener.landlordShare': 'Part bailleur',
        'waterSoftener.tenantShare': 'Part locataire',
        'electricity.tariffMode': 'Option tarifaire',
        'electricity.subscriptionUnit': "Unité de l'abonnement",
        'electricity.mainBasePrevious': 'Compteur général Base, index précédent (kWh)',
        'electricity.mainBase': 'Compteur général Base, index actuel (kWh)',
        'electricity.deltaMainBase': 'Compteur général Base, consommation (kWh)',
        'electricity.mainHcPrevious': 'Compteur général HC, index précédent (kWh)',
        'electricity.mainHc': 'Compteur général HC, index actuel (kWh)',
        'electricity.deltaMainHc': 'Compteur général HC, consommation (kWh)',
        'electricity.mainHpPrevious': 'Compteur général HP, index précédent (kWh)',
        'electricity.mainHp': 'Compteur général HP, index actuel (kWh)',
        'electricity.deltaMainHp': 'Compteur général HP, consommation (kWh)',
        'electricity.studioBasePrevious': 'Studio Base, index précédent (kWh)',
        'electricity.studioBase': 'Studio Base, index actuel (kWh)',
        'electricity.deltaStudioBase': 'Studio Base, consommation (kWh)',
        'electricity.studioHcPrevious': 'Studio HC, index précédent (kWh)',
        'electricity.studioHc': 'Studio HC, index actuel (kWh)',
        'electricity.deltaStudioHc': 'Studio HC, consommation (kWh)',
        'electricity.studioHpPrevious': 'Studio HP, index précédent (kWh)',
        'electricity.studioHp': 'Studio HP, index actuel (kWh)',
        'electricity.deltaStudioHp': 'Studio HP, consommation (kWh)',
        'electricity.excisePerKwh': 'Accise au kWh',
        'electricity.kwhPriceBase': 'Prix du kWh Base',
        'electricity.kwhPriceHc': 'Prix du kWh HC',
        'electricity.kwhPriceHp': 'Prix du kWh HP',
        'electricity.subscriptionPerUnit': 'Abonnement par unité',
        'electricity.subscriptionUnits': "Unités d'abonnement",
        'electricity.ctaTax': 'CTA',
        'electricity.vat': 'TVA',
        'electricity.landlordShare': 'Part bailleur',
        'electricity.tenantShare': 'Part locataire',
        'electricity.bill': 'Facture',
        'internet.billedAmount': 'Facture du mois',
        'internet.landlordShare': 'Part bailleur',
        'internet.tenantShare': 'Part locataire',
        'heatPumpMaintenance.billedAmount': 'Montant du mois (locataire)',
      },
    },
    needsUpgrade: 'Ce fichier est à un ancien format : mettez-le à niveau pour le modifier.',
    problems: {
      'schema-version':
        'La version du format du fichier est inconnue, plus récente ou trop ancienne.',
      months: 'Les mois sont vides, plus de douze, en double ou dans le désordre.',
      sections: "Un mois n'a pas ses sept sections.",
      'water-index': "Un index du compte d'eau n'est pas un nombre entier.",
      'estimated-keys': "La liste des valeurs estimées d'un mois est mal formée.",
      'closed-on': 'La date de clôture est mal formée.',
      'previous-period-id':
        "L'identifiant de la période précédente (previousPeriodId) est mal formé ou désigne la période elle-même.",
      'end-before-start':
        'La date de début du mois ne peut pas être plus avancée que la date de fin de mois.',
    },
    // Appended to a notice: the months at fault, nothing when the rule names none.
    atMonths: (months: string[] = []) => {
      if (!months.length) return ''
      const label = months.length > 1 ? 'mois concernés' : 'mois concerné'
      return ` (${label} : ${frList.format(months)})`
    },
    warningNotice:
      'Certaines données du fichier sont à compléter. La période reste modifiable : renseignez-les dans le mois concerné.',
    warnings: {
      'invalid-tariff-mode':
        "Le mode tarifaire d'un mois est absent ou inconnu (base ou heures creuses/pleines attendu).",
      'invalid-subscription-unit':
        "L'unité d'abonnement d'un mois est absente ou inconnue (jour ou mois attendu).",
    },
  },
  upgrade: {
    title: 'Mise à jour des périodes',
    banner: (count: number) =>
      count > 1
        ? `${count} périodes doivent être mises à jour vers le nouveau format de fichier.`
        : 'Une période doit être mise à jour vers le nouveau format de fichier.',
    bannerLink: 'Mettre à jour',
    list: (ids: string[]) =>
      `${ids.length > 1 ? 'Les périodes' : 'La période'} ${frList.format(ids.map(periodLabel))} ${ids.length > 1 ? 'sont' : 'est'} à mettre à jour vers le nouveau format de fichier.`,
    notUpgradable: (ids: string[]) =>
      `${ids.length > 1 ? 'Les périodes' : 'La période'} ${frList.format(ids.map(periodLabel))} ne ${ids.length > 1 ? 'peuvent' : 'peut'} pas encore être mise${ids.length > 1 ? 's' : ''} à jour : le fichier a un autre problème, à corriger d'abord (voir la page de la période).`,
    button: 'Mettre à jour',
    upToDate: 'Toutes les périodes sont à jour',
    backHome: 'Retour à la liste des périodes',
    done: 'Les périodes sont mises à jour.',
    closedV2: (ids: string[]) =>
      `${ids.length > 1 ? 'Les périodes clôturées' : 'La période clôturée'} ${frList.format(ids.map(periodLabel))} ${ids.length > 1 ? 'sont' : 'est'} encore au format 2 : le changement de nom des périodes attend sa mise au format 3.`,
    incomplete:
      "Toutes les périodes n'ont pas pu être lues. Rouvrez cette page une fois le réseau revenu.",
    v4: {
      list: (ids: string[]) =>
        `${ids.length > 1 ? 'Les périodes' : 'La période'} ${frList.format(ids.map(periodLabel))} ${ids.length > 1 ? 'vont' : 'va'} être renommée${ids.length > 1 ? 's' : ''} d'après ses dates, avec les photos des compteurs.`,
      confirm: "Mes autres appareils n'ont plus aucune modification à enregistrer.",
      offline: 'Hors ligne : la mise à jour des noms de période a besoin du réseau.',
      running: 'Mise à jour en cours…',
      pending:
        "Des modifications attendent d'être enregistrées sur cet appareil. Réessayez une fois qu'elles sont enregistrées.",
      badFile: (id: string) =>
        `La mise à jour n'a pas démarré : la période ${periodLabel(id)} ne peut pas être lue, a une erreur ou n'a pas de date de début.`,
      clash: (id: string) =>
        `La mise à jour n'a pas démarré : la période ${periodLabel(id)} a les mêmes dates qu'une autre. Corrigez-la dans le dépôt de données.`,
      mismatch: (id: string) =>
        `La mise à jour s'est arrêtée : l'ancienne et la nouvelle version de la période ${periodLabel(id)} diffèrent. Rien n'a été supprimé pour elle ; corrigez-la dans le dépôt de données puis cliquez à nouveau.`,
      failed: "La mise à jour s'est interrompue. Cliquez à nouveau pour la terminer.",
    },
  },
  session: {
    confirmSignOut(pendingCount: number): string {
      const plural = pendingCount > 1 ? 's' : ''
      return `${pendingCount} modification${plural} pas encore enregistrée${plural}. Se déconnecter quand même ?`
    },
  },
} as const
