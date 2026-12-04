const LANGUAGE_KEY = 'adent-lab-language';
const BACKUP_VERSION = 1;
const DEFAULT_FILTER = 'all';
const MAX_PHOTO_DATA_LENGTH = 2_500_000;
const MAX_PHOTO_FILE_SIZE = 20 * 1024 * 1024;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const translations = {
  fr: {
    appTitle: 'Commandes · Adent Laboratoire Dentaire',
    appDescription: 'Gestion des commandes d’Adent Laboratoire Dentaire.',
    localBadge: 'Compte connecté', languageLabel: 'Langue', backup: 'Sauvegarder',
    installApp: 'Installer l’application', installTitle: 'Installer Adent sur cet appareil',
    appInstalled: 'Application déjà installée',
    installInstructions: 'Dans Chrome sur Android, ouvrez le menu ⋮ puis choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ». Si l’option n’apparaît pas, ouvrez cette page dans Chrome et réessayez.',
    closeInstall: 'Fermer les instructions',
    changePassword: 'Changer le mot de passe', changePasswordTitle: 'Changer le mot de passe',
    currentPassword: 'Mot de passe actuel', newAccountPassword: 'Nouveau mot de passe (12 caractères minimum)',
    confirmPassword: 'Confirmer le nouveau mot de passe', savePassword: 'Enregistrer le mot de passe',
    passwordMismatch: 'Les nouveaux mots de passe ne correspondent pas.',
    passwordChanged: 'Mot de passe mis à jour.', incorrectPassword: 'Le mot de passe actuel est incorrect.',
    invalidNewPassword: 'Le nouveau mot de passe doit contenir entre 12 et 128 caractères.',
    manageUsers: 'Gérer les accès', logout: 'Se déconnecter',
    authEyebrow: 'ADENT · LABORATOIRE DENTAIRE', authTitle: 'Accès au laboratoire',
    authDescription: 'Connectez-vous avec votre compte personnel pour consulter les commandes partagées.',
    email: 'Adresse e-mail', password: 'Mot de passe', signIn: 'Se connecter',
    loginError: 'E-mail ou mot de passe incorrect.',
    loginThrottled: 'Trop de tentatives. Réessayez dans quelques minutes.',
    serviceUnavailable: 'Service du laboratoire indisponible. Vérifiez la connexion et réessayez.',
    sessionExpired: 'Votre session a expiré. Connectez-vous à nouveau.',
    serverSaveError: 'Impossible d’enregistrer. Vérifiez la connexion et réessayez.',
    orderConflict: 'Cette commande a changé sur un autre appareil. Actualisez et réessayez.',
    permissionDenied: 'Votre compte ne permet pas cette action.',
    newOrderNotification: 'Nouvelle commande ajoutée par un autre membre.',
    usersEyebrow: 'ADMINISTRATION', usersTitle: 'Accès au laboratoire',
    displayName: 'Nom', newPassword: 'Mot de passe temporaire (12 caractères minimum)',
    createUser: 'Créer un compte', userAccessHelp: 'Transmettez les identifiants à chaque personne de façon privée.',
    loadingUsers: 'Chargement des comptes…', usersLoadError: 'Impossible de charger les comptes.',
    noUsers: 'Aucun autre compte.', accountRole: 'Rôle du compte',
    staffRole: 'Équipe', managerRole: 'Responsable des commandes',
    userCreated: 'Compte créé.', userCreateError: 'Impossible de créer ce compte.',
    deactivateUser: 'Désactiver', reactivateUser: 'Réactiver',
    confirmDeactivateUser: 'Désactiver ce compte ? Ses sessions ouvertes seront fermées.',
    userDeactivated: 'Compte désactivé.', userReactivated: 'Compte réactivé.',
    userStatusError: 'Impossible de modifier l’accès à ce compte.',
    emailAlreadyExists: 'Cette adresse e-mail est déjà utilisée.',
    invalidUser: 'Vérifiez le nom, l’adresse e-mail et le mot de passe (12 caractères minimum).',
    heroEyebrow: 'ADENT · LABORATOIRE DENTAIRE', heroTitle: 'Gestion des commandes',
    heroDescription: 'Enregistrez les commandes et suivez leur avancement depuis un seul endroit.',
    creatorCredit: 'Créée par Jose David Galiano pour Adent Labo',
    newOrder: 'Nouvelle commande', privacyTitle: 'Commandes partagées du laboratoire',
    privacyText: 'Les commandes sont stockées sur le serveur du laboratoire et partagées entre les comptes. Chaque personne doit utiliser son propre compte.',
    pushLimit: 'Les notifications Android et leur bouton d’activation sont réservés aux comptes responsables et administrateurs. Aucun nom de patient n’est inclus.',
    enableNotifications: 'Activer les notifications', disableNotifications: 'Désactiver les notifications',
    pushNotConfigured: 'Notifications non configurées', pushUnsupported: 'Notifications indisponibles',
    pushPermissionDenied: 'Autorisez les notifications dans les réglages Android et du navigateur.',
    pushEnabled: 'Notifications activées sur cet appareil.', pushDisabled: 'Notifications désactivées sur cet appareil.',
    pushSubscribeError: 'Impossible de configurer les notifications sur cet appareil.',
    urgentLabel: 'Urgent',
    markUrgent: 'Marquer comme urgente', removeUrgency: 'Retirer le statut urgent',
    overviewLabel: 'Résumé des commandes', pendingLabel: 'À traiter', pendingFoot: 'à préparer',
    completedLabel: 'Terminées', completedFoot: 'commandes clôturées', totalLabel: 'Total',
    totalFoot: 'toutes les commandes', tracking: 'SUIVI', ordersTitle: 'Commandes du laboratoire',
    footerBrand: 'ADENT · LABORATOIRE DENTAIRE',
    restoreBackup: 'Restaurer une sauvegarde', exportCsv: 'Exporter en CSV',
    searchPlaceholder: 'Rechercher un produit, un patient, un dentiste ou une référence',
    filterAll: 'Toutes', filterPending: 'À traiter', filterCompleted: 'Terminées',
    filterMaterial: 'Achats labo',
    footerLocal: 'Synchronisation sécurisée du laboratoire', dialogEyebrow: 'NOUVELLE COMMANDE',
    newDialogTitle: 'Nouvelle commande', editDialogTitle: 'Modifier la commande',
    editDialogEyebrow: 'MODIFIER LA COMMANDE',
    closeDialog: 'Fermer le formulaire', orderType: 'Type de commande',
    clinicalOrder: 'Commande clinique', materialOrder: 'Achat pour le laboratoire',
    dentist: 'Nom du dentiste', patient: 'Nom du patient', implantBrand: 'Marque de l’implant',
    components: 'Composants', componentsHelp: 'Une ligne par référence',
    addReference: '＋ Ajouter une référence', componentReference: 'Référence / composant',
    units: 'Unités', removeLine: 'Supprimer cette ligne', productName: 'Matériel ou produit',
    productReference: 'Référence (facultatif)', quantity: 'Quantité',
    productDetails: 'Précisions (facultatif)', productPhoto: 'Photo du produit',
    photoHelp: 'Ajoutez une photo pour faciliter l’identification et l’achat.',
    choosePhoto: 'Ajouter une photo', removePhoto: 'Retirer la photo',
    openProductPhoto: 'Ouvrir et agrandir la photo du produit',
    photoViewerTitle: 'Photo du produit', closePhotoViewer: 'Fermer la photo',
    zoomIn: 'Agrandir', zoomOut: 'Réduire', zoomFit: 'Ajuster à l’écran',
    completionHelp: 'La date est ajoutée au moment de la clôture ou de l’achat.',
    cancel: 'Annuler', saveOrder: 'Enregistrer', saveChanges: 'Enregistrer les modifications',
    typeDental: 'Commande clinique', typeMaterial: 'Achat pour le laboratoire',
    statusPending: 'À traiter', statusDentalDone: 'Terminée', statusPurchased: 'Acheté',
    registeredAt: 'Créée le {date}', completedAt: 'Terminée le', purchasedAt: 'Acheté le',
    edit: 'Modifier', reopen: 'Rouvrir', markDone: 'Marquer comme terminée',
    markPurchased: 'Marquer comme acheté', delete: 'Supprimer',
    confirmDelete: 'Supprimer cette commande ?', confirmRestore: 'Cette sauvegarde remplacera toutes les commandes du serveur pour le laboratoire. Continuer ?',
    emptyTitle: 'Aucune commande pour le moment', emptyDescription: 'Les nouvelles commandes apparaîtront ici pour faciliter leur suivi.',
    noResultsTitle: 'Aucune commande correspondante', noResultsDescription: 'Modifiez votre recherche ou le filtre sélectionné.',
    firstOrder: 'Créer la première commande', saved: 'Commande enregistrée',
    changesSaved: 'Modifications enregistrées', reopened: 'Commande rouverte',
    dentalCompleted: 'Commande marquée comme terminée', materialPurchased: 'Achat marqué comme effectué',
    deleted: 'Commande supprimée', backupRestored: 'Sauvegarde restaurée',
    invalidBackup: 'Cette sauvegarde est invalide ou incompatible.',
    restoreFailed: 'Impossible de restaurer la sauvegarde.',
    requiredDental: 'Renseignez le dentiste, le patient, la marque et une référence valide.',
    requiredMaterial: 'Indiquez le produit et une quantité valide.',
    imageUnsupported: 'Choisissez une photo lisible depuis cet appareil.',
    imageTooLarge: 'La photo doit faire moins de 20 Mo.',
    imageReadError: 'Impossible de lire cette image.', photoAdded: 'Photo ajoutée.',
    storageError: 'Enregistrement impossible : libérez de l’espace ou exportez une sauvegarde.',
    languageSaved: 'Langue mise à jour', languageStorageError: 'Langue modifiée pour cette session seulement.',
    csvDate: 'Date', csvType: 'Type',
    csvDentist: 'Dentiste', csvPatient: 'Patient', csvImplant: 'Marque de l’implant',
    csvProduct: 'Produit / matériel', csvReference: 'Référence / composant',
    csvQuantity: 'Quantité', csvStatus: 'État', csvUrgent: 'Urgence',
    csvCompletionDate: 'Date de clôture'
  },
  es: {
    appTitle: 'Pedidos · Adent Laboratorio Dental',
    appDescription: 'Gestión de pedidos de Adent Laboratorio Dental.',
    localBadge: 'Sesión iniciada', languageLabel: 'Idioma', backup: 'Copia de seguridad',
    installApp: 'Instalar aplicación', installTitle: 'Instalar Adent en este dispositivo',
    appInstalled: 'Aplicación ya instalada',
    installInstructions: 'En Chrome para Android, abre el menú ⋮ y elige «Instalar aplicación» o «Añadir a pantalla de inicio». Si no aparece la opción, abre esta página en Chrome e inténtalo de nuevo.',
    closeInstall: 'Cerrar instrucciones',
    changePassword: 'Cambiar contraseña', changePasswordTitle: 'Cambiar contraseña',
    currentPassword: 'Contraseña actual', newAccountPassword: 'Nueva contraseña (mínimo 12 caracteres)',
    confirmPassword: 'Confirmar la nueva contraseña', savePassword: 'Guardar contraseña',
    passwordMismatch: 'Las nuevas contraseñas no coinciden.',
    passwordChanged: 'Contraseña actualizada.', incorrectPassword: 'La contraseña actual no es correcta.',
    invalidNewPassword: 'La nueva contraseña debe tener entre 12 y 128 caracteres.',
    manageUsers: 'Gestionar accesos', logout: 'Cerrar sesión',
    authEyebrow: 'ADENT · LABORATORIO DENTAL', authTitle: 'Acceso al laboratorio',
    authDescription: 'Inicia sesión con tu cuenta personal para consultar los pedidos compartidos.',
    email: 'Correo electrónico', password: 'Contraseña', signIn: 'Iniciar sesión',
    loginError: 'Correo o contraseña incorrectos.',
    loginThrottled: 'Demasiados intentos. Espera unos minutos antes de volver a probar.',
    serviceUnavailable: 'El servicio del laboratorio no está disponible. Comprueba la conexión e inténtalo de nuevo.',
    sessionExpired: 'La sesión ha caducado. Inicia sesión de nuevo.',
    serverSaveError: 'No se pudo guardar. Comprueba la conexión e inténtalo de nuevo.',
    orderConflict: 'Otro dispositivo ha modificado este pedido. Actualiza e inténtalo de nuevo.',
    permissionDenied: 'Tu cuenta no permite esta acción.',
    newOrderNotification: 'Otro miembro ha añadido un pedido.',
    usersEyebrow: 'ADMINISTRACIÓN', usersTitle: 'Acceso al laboratorio',
    displayName: 'Nombre', newPassword: 'Contraseña temporal (mínimo 12 caracteres)',
    createUser: 'Crear cuenta', userAccessHelp: 'Comparte las credenciales con cada persona de forma privada.',
    loadingUsers: 'Cargando cuentas…', usersLoadError: 'No se pudieron cargar las cuentas.',
    noUsers: 'Todavía no hay otras cuentas.', accountRole: 'Rol de la cuenta',
    staffRole: 'Equipo', managerRole: 'Responsable de pedidos',
    userCreated: 'Cuenta creada.', userCreateError: 'No se pudo crear esta cuenta.',
    deactivateUser: 'Desactivar', reactivateUser: 'Reactivar',
    confirmDeactivateUser: '¿Desactivar esta cuenta? Se cerrarán sus sesiones activas.',
    userDeactivated: 'Cuenta desactivada.', userReactivated: 'Cuenta reactivada.',
    userStatusError: 'No se pudo cambiar el acceso a esta cuenta.',
    emailAlreadyExists: 'Este correo ya está en uso.',
    invalidUser: 'Revisa el nombre, el correo y la contraseña (mínimo 12 caracteres).',
    heroEyebrow: 'ADENT · LABORATORIO DENTAL', heroTitle: 'Gestión de pedidos',
    heroDescription: 'Registra pedidos y consulta su estado en un solo lugar.',
    creatorCredit: 'Creada por Jose David Galiano para Adent Labo',
    newOrder: 'Nuevo pedido', privacyTitle: 'Pedidos compartidos del laboratorio',
    privacyText: 'Los pedidos se guardan en el servidor del laboratorio y se comparten entre las cuentas. Cada persona debe usar su propia cuenta.',
    pushLimit: 'Las notificaciones Android y su botón de activación están reservados para las cuentas de responsables y administradores. No incluyen nombres de pacientes.',
    enableNotifications: 'Activar notificaciones', disableNotifications: 'Desactivar notificaciones',
    pushNotConfigured: 'Notificaciones sin configurar', pushUnsupported: 'Notificaciones no disponibles',
    pushPermissionDenied: 'Permite las notificaciones en los ajustes de Android y del navegador.',
    pushEnabled: 'Notificaciones activadas en este dispositivo.', pushDisabled: 'Notificaciones desactivadas en este dispositivo.',
    pushSubscribeError: 'No se pudieron configurar las notificaciones en este dispositivo.',
    urgentLabel: 'Urgente',
    markUrgent: 'Marcar como urgente', removeUrgency: 'Quitar la marca de urgente',
    overviewLabel: 'Resumen de pedidos', pendingLabel: 'Pendientes', pendingFoot: 'por preparar',
    completedLabel: 'Completados', completedFoot: 'pedidos finalizados', totalLabel: 'Total',
    totalFoot: 'todos los pedidos', tracking: 'SEGUIMIENTO', ordersTitle: 'Pedidos del laboratorio',
    footerBrand: 'ADENT · LABORATORIO DENTAL',
    restoreBackup: 'Restaurar copia', exportCsv: 'Exportar CSV',
    searchPlaceholder: 'Buscar producto, paciente, dentista o referencia',
    filterAll: 'Todos', filterPending: 'Pendientes', filterCompleted: 'Completados',
    filterMaterial: 'Materiales',
    footerLocal: 'Sincronización segura del laboratorio', dialogEyebrow: 'NUEVO PEDIDO',
    newDialogTitle: 'Nuevo pedido', editDialogTitle: 'Editar pedido',
    editDialogEyebrow: 'EDITAR PEDIDO',
    closeDialog: 'Cerrar formulario', orderType: 'Tipo de pedido',
    clinicalOrder: 'Pedido clínico', materialOrder: 'Compra para el laboratorio',
    dentist: 'Nombre del dentista', patient: 'Nombre del paciente', implantBrand: 'Marca del implante',
    components: 'Componentes', componentsHelp: 'Una línea por referencia',
    addReference: '＋ Añadir referencia', componentReference: 'Referencia / componente',
    units: 'Unidades', removeLine: 'Eliminar esta línea', productName: 'Material o producto',
    productReference: 'Referencia (opcional)', quantity: 'Cantidad',
    productDetails: 'Detalles (opcional)', productPhoto: 'Foto del producto',
    photoHelp: 'Añade una foto para facilitar la identificación y la compra.',
    choosePhoto: 'Añadir foto', removePhoto: 'Quitar foto',
    openProductPhoto: 'Abrir y ampliar la foto del producto',
    photoViewerTitle: 'Foto del producto', closePhotoViewer: 'Cerrar foto',
    zoomIn: 'Ampliar', zoomOut: 'Reducir', zoomFit: 'Ajustar a la pantalla',
    completionHelp: 'La fecha se añade al finalizar el pedido o realizar la compra.',
    cancel: 'Cancelar', saveOrder: 'Guardar pedido', saveChanges: 'Guardar cambios',
    typeDental: 'Pedido clínico', typeMaterial: 'Compra de laboratorio',
    statusPending: 'Pendiente', statusDentalDone: 'Realizado', statusPurchased: 'Comprado',
    registeredAt: 'Registrado el {date}', completedAt: 'Realizado el', purchasedAt: 'Comprado el',
    edit: 'Editar', reopen: 'Reabrir', markDone: 'Marcar realizado',
    markPurchased: 'Marcar como comprado', delete: 'Eliminar',
    confirmDelete: '¿Eliminar este pedido?', confirmRestore: 'Esta copia reemplazará todos los pedidos del servidor para el laboratorio. ¿Continuar?',
    emptyTitle: 'Todavía no hay pedidos', emptyDescription: 'Los nuevos pedidos aparecerán aquí para que puedas seguirlos.',
    noResultsTitle: 'No hay pedidos con estos filtros', noResultsDescription: 'Prueba otra búsqueda o cambia el filtro.',
    firstOrder: 'Crear el primer pedido', saved: 'Pedido guardado',
    changesSaved: 'Cambios guardados', reopened: 'Pedido reabierto',
    dentalCompleted: 'Pedido marcado como realizado', materialPurchased: 'Compra marcada como realizada',
    deleted: 'Pedido eliminado', backupRestored: 'Copia restaurada',
    invalidBackup: 'La copia no es válida o no es compatible.',
    restoreFailed: 'No se pudo restaurar la copia.',
    requiredDental: 'Indica el dentista, el paciente, la marca y una referencia válida.',
    requiredMaterial: 'Indica el producto y una cantidad válida.',
    imageUnsupported: 'Elige una foto legible en este dispositivo.',
    imageTooLarge: 'La foto debe ocupar menos de 20 MB.',
    imageReadError: 'No se pudo leer esta imagen.', photoAdded: 'Foto añadida.',
    storageError: 'No se pudo guardar: libera espacio o exporta una copia.',
    languageSaved: 'Idioma actualizado', languageStorageError: 'El idioma solo se ha cambiado durante esta sesión.',
    csvDate: 'Fecha', csvType: 'Tipo',
    csvDentist: 'Dentista', csvPatient: 'Paciente', csvImplant: 'Marca del implante',
    csvProduct: 'Producto / material', csvReference: 'Referencia / componente',
    csvQuantity: 'Cantidad', csvStatus: 'Estado', csvUrgent: 'Urgencia',
    csvCompletionDate: 'Fecha de finalización'
  },
  en: {
    appTitle: 'Orders · Adent Dental Laboratory',
    appDescription: 'Order management for Adent Dental Laboratory.',
    localBadge: 'Signed in', languageLabel: 'Language', backup: 'Back up',
    installApp: 'Install app', installTitle: 'Install Adent on this device',
    appInstalled: 'App already installed',
    installInstructions: 'In Chrome on Android, open the ⋮ menu and choose “Install app” or “Add to Home screen”. If the option is not shown, open this page in Chrome and try again.',
    closeInstall: 'Close instructions',
    changePassword: 'Change password', changePasswordTitle: 'Change password',
    currentPassword: 'Current password', newAccountPassword: 'New password (at least 12 characters)',
    confirmPassword: 'Confirm new password', savePassword: 'Save password',
    passwordMismatch: 'The new passwords do not match.',
    passwordChanged: 'Password updated.', incorrectPassword: 'The current password is incorrect.',
    invalidNewPassword: 'The new password must be between 12 and 128 characters.',
    manageUsers: 'Manage access', logout: 'Sign out',
    authEyebrow: 'ADENT · DENTAL LABORATORY', authTitle: 'Laboratory sign-in',
    authDescription: 'Sign in with your personal account to view shared orders.',
    email: 'Email address', password: 'Password', signIn: 'Sign in',
    loginError: 'Incorrect email or password.',
    loginThrottled: 'Too many attempts. Please wait a few minutes and try again.',
    serviceUnavailable: 'The laboratory service is unavailable. Check your connection and try again.',
    sessionExpired: 'Your session expired. Please sign in again.',
    serverSaveError: 'Could not save. Check your connection and try again.',
    orderConflict: 'Another device changed this order. Refresh and try again.',
    permissionDenied: 'Your account does not allow this action.',
    newOrderNotification: 'Another team member added an order.',
    usersEyebrow: 'ADMINISTRATION', usersTitle: 'Laboratory access',
    displayName: 'Name', newPassword: 'Temporary password (at least 12 characters)',
    createUser: 'Create account', userAccessHelp: 'Share each person’s credentials privately.',
    loadingUsers: 'Loading accounts…', usersLoadError: 'Could not load accounts.',
    noUsers: 'There are no other accounts yet.', accountRole: 'Account role',
    staffRole: 'Team', managerRole: 'Order manager',
    userCreated: 'Account created.', userCreateError: 'Could not create this account.',
    deactivateUser: 'Deactivate', reactivateUser: 'Reactivate',
    confirmDeactivateUser: 'Deactivate this account? Its active sessions will be signed out.',
    userDeactivated: 'Account deactivated.', userReactivated: 'Account reactivated.',
    userStatusError: 'Could not change access for this account.',
    emailAlreadyExists: 'That email address is already in use.',
    invalidUser: 'Check the name, email and password (at least 12 characters).',
    heroEyebrow: 'ADENT · DENTAL LABORATORY', heroTitle: 'Order management',
    heroDescription: 'Record orders and track their status in one place.',
    creatorCredit: 'Created by Jose David Galiano for Adent Labo',
    newOrder: 'New order', privacyTitle: 'Shared laboratory orders',
    privacyText: 'Orders are stored on the laboratory server and shared between accounts. Each person must use their own account.',
    pushLimit: 'Android notifications and their activation button are available only to manager and administrator accounts. They never include patient names.',
    enableNotifications: 'Enable notifications', disableNotifications: 'Disable notifications',
    pushNotConfigured: 'Notifications not configured', pushUnsupported: 'Notifications unavailable',
    pushPermissionDenied: 'Allow notifications in Android and browser settings.',
    pushEnabled: 'Notifications enabled on this device.', pushDisabled: 'Notifications disabled on this device.',
    pushSubscribeError: 'Could not configure notifications on this device.',
    urgentLabel: 'Urgent',
    markUrgent: 'Mark as urgent', removeUrgency: 'Remove urgent status',
    overviewLabel: 'Order summary', pendingLabel: 'Pending', pendingFoot: 'to prepare',
    completedLabel: 'Completed', completedFoot: 'orders closed', totalLabel: 'Total',
    totalFoot: 'all orders', tracking: 'TRACKING', ordersTitle: 'Laboratory orders',
    footerBrand: 'ADENT · DENTAL LABORATORY',
    restoreBackup: 'Restore backup', exportCsv: 'Export CSV',
    searchPlaceholder: 'Search product, patient, dentist or reference',
    filterAll: 'All', filterPending: 'Pending', filterCompleted: 'Completed',
    filterMaterial: 'Lab materials',
    footerLocal: 'Secure laboratory sync', dialogEyebrow: 'NEW ORDER',
    newDialogTitle: 'New order', editDialogTitle: 'Edit order',
    editDialogEyebrow: 'EDIT ORDER',
    closeDialog: 'Close form', orderType: 'Order type',
    clinicalOrder: 'Clinical order', materialOrder: 'Laboratory purchase',
    dentist: 'Dentist name', patient: 'Patient name', implantBrand: 'Implant brand',
    components: 'Components', componentsHelp: 'One line per reference',
    addReference: '＋ Add reference', componentReference: 'Reference / component',
    units: 'Units', removeLine: 'Remove this line', productName: 'Material or product',
    productReference: 'Reference (optional)', quantity: 'Quantity',
    productDetails: 'Details (optional)', productPhoto: 'Product photo',
    photoHelp: 'Add a photo to make identification and purchasing easier.',
    choosePhoto: 'Add photo', removePhoto: 'Remove photo',
    openProductPhoto: 'Open and enlarge the product photo',
    photoViewerTitle: 'Product photo', closePhotoViewer: 'Close photo',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomFit: 'Fit to screen',
    completionHelp: 'The date is recorded when the order is completed or purchased.',
    cancel: 'Cancel', saveOrder: 'Save order', saveChanges: 'Save changes',
    typeDental: 'Clinical order', typeMaterial: 'Laboratory purchase',
    statusPending: 'Pending', statusDentalDone: 'Completed', statusPurchased: 'Purchased',
    registeredAt: 'Created {date}', completedAt: 'Completed on', purchasedAt: 'Purchased on',
    edit: 'Edit', reopen: 'Reopen', markDone: 'Mark completed',
    markPurchased: 'Mark as purchased', delete: 'Delete',
    confirmDelete: 'Delete this order?', confirmRestore: 'This backup will replace every order on the laboratory server for everyone. Continue?',
    emptyTitle: 'No orders yet', emptyDescription: 'New orders will appear here so you can keep track of them.',
    noResultsTitle: 'No matching orders', noResultsDescription: 'Try another search or change the selected filter.',
    firstOrder: 'Create the first order', saved: 'Order saved',
    changesSaved: 'Changes saved', reopened: 'Order reopened',
    dentalCompleted: 'Order marked as completed', materialPurchased: 'Purchase marked as complete',
    deleted: 'Order deleted', backupRestored: 'Backup restored',
    invalidBackup: 'This backup is invalid or incompatible.',
    restoreFailed: 'Could not restore the backup.',
    requiredDental: 'Enter the dentist, patient, implant brand and a valid reference.',
    requiredMaterial: 'Enter the product and a valid quantity.',
    imageUnsupported: 'Choose a photo this device can read.',
    imageTooLarge: 'The photo must be smaller than 20 MB.',
    imageReadError: 'Could not read this image.', photoAdded: 'Photo added.',
    storageError: 'Could not save: free up space or export a backup.',
    languageSaved: 'Language updated', languageStorageError: 'The language changed for this session only.',
    csvDate: 'Date', csvType: 'Type',
    csvDentist: 'Dentist', csvPatient: 'Patient', csvImplant: 'Implant brand',
    csvProduct: 'Product / material', csvReference: 'Reference / component',
    csvQuantity: 'Quantity', csvStatus: 'Status', csvUrgent: 'Urgency',
    csvCompletionDate: 'Completion date'
  }
};

function loadLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    return Object.prototype.hasOwnProperty.call(translations, saved) ? saved : 'fr';
  } catch (error) {
    console.error('The interface language could not be loaded.', error);
    return 'fr';
  }
}

let language = loadLanguage();
const t = (key, values = {}) => Object.entries(values).reduce(
  (text, [name, value]) => text.replaceAll(`{${name}}`, value),
  translations[language][key] ?? translations.fr[key] ?? key
);
const localDate = (date = new Date()) => {
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

let orders = [];
let activeFilter = DEFAULT_FILTER;
let editingId = null;
let pendingPhoto = '';
let photoProcessing = false;
let deferredInstallPrompt = null;
let photoZoom = 1;
let toastTimer;
let currentUser = null;
let realtimeSource = null;
let pushConfiguration = null;

function isValidOrder(order) {
  if (!order || typeof order !== 'object') return false;
  const type = order.type ?? 'dental';
  const commonFieldsValid = typeof order.id === 'string' &&
    typeof order.createdAt === 'string' &&
    typeof order.completed === 'boolean' &&
    typeof order.completedAt === 'string' &&
    (order.type === undefined || type === 'dental' || type === 'material');
  if (!commonFieldsValid) return false;
  if (type === 'material') {
    return typeof order.product === 'string' && Boolean(order.product.trim()) &&
      typeof order.reference === 'string' &&
      typeof order.details === 'string' &&
      Number.isInteger(order.quantity) && order.quantity > 0 &&
      typeof order.photo === 'string' &&
      (order.photo === '' || (order.photo.startsWith('data:image/jpeg;base64,') &&
        order.photo.length <= MAX_PHOTO_DATA_LENGTH)) &&
      (order.urgent === undefined || typeof order.urgent === 'boolean');
  }
  return typeof order.dentist === 'string' &&
    typeof order.patient === 'string' &&
    typeof order.brand === 'string' &&
    Array.isArray(order.items) && order.items.length > 0 &&
    order.items.every(item => item && typeof item.reference === 'string' &&
      Number.isInteger(item.units) && item.units > 0) &&
    (order.urgent === undefined || typeof order.urgent === 'boolean');
}

function applyTranslations() {
  document.documentElement.lang = language;
  document.title = t('appTitle');
  $('meta[name="description"]').content = t('appDescription');
  $('#languageSelect').value = language;
  $('#loginLanguageSelect').value = language;
  $$('[data-i18n]').forEach(element => {
    element.textContent = t(element.dataset.i18n);
  });
  $$('[data-i18n-placeholder]').forEach(element => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  $$('[data-i18n-aria]').forEach(element => {
    element.setAttribute('aria-label', t(element.dataset.i18nAria));
  });
  $('#searchInput').placeholder = t('searchPlaceholder');
  updateInstallButtons();
}

function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' })
    .format(new Date(`${date}T00:00:00`));
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[character]));
}

function makeId() {
  return globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

async function apiRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
  } catch (error) {
    throw new ApiError(0, 'network_error');
  }

  const result = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    const apiError = new ApiError(response.status, result?.error ?? 'server_error');
    if (response.status === 401 && path !== '/api/login' && path !== '/api/me') {
      endSession(true);
    }
    throw apiError;
  }
  return result;
}

function apiErrorMessage(error, fallback = 'serverSaveError') {
  const messages = {
    order_changed_by_another_user: 'orderConflict',
    email_already_exists: 'emailAlreadyExists',
    invalid_user: 'invalidUser',
    incorrect_password: 'incorrectPassword',
    invalid_new_password: 'invalidNewPassword',
    invalid_backup: 'invalidBackup',
    server_error: 'serverSaveError'
  };
  return t(messages[error.message] ?? fallback);
}

function setAuthenticatedUser(user) {
  currentUser = user;
  const signedIn = Boolean(user);
  $('#authScreen').hidden = signedIn;
  $('#appShell').hidden = !signedIn;
  $('#accountName').textContent = user?.displayName ?? '';
  $('#pushBtn').hidden = !['admin', 'manager'].includes(user?.role);
  $('#usersBtn').hidden = user?.role !== 'admin';
  $('#restoreBtn').hidden = user?.role !== 'admin';
  if (!signedIn) {
    pushConfiguration = null;
    realtimeSource?.close();
    realtimeSource = null;
    orders = [];
    render();
  } else {
    refreshPushButton();
  }
}

function endSession(expired = false) {
  setAuthenticatedUser(null);
  if (expired) {
    $('#loginMessage').textContent = t('sessionExpired');
    $('#loginMessage').hidden = false;
  }
}

async function refreshOrders() {
  const expectedUserId = currentUser?.id;
  const saved = await apiRequest('/api/orders');
  if (!currentUser || currentUser.id !== expectedUserId) return;
  if (!Array.isArray(saved) || !saved.every(isValidOrder)) {
    throw new ApiError(502, 'invalid_orders_response');
  }
  orders = saved;
  render();
}

async function saveOrder(order, wasEditing) {
  const saved = await apiRequest(
    wasEditing ? `/api/orders/${encodeURIComponent(order.id)}` : '/api/orders',
    { method: wasEditing ? 'PUT' : 'POST', body: JSON.stringify(order) }
  );
  orders = wasEditing
    ? orders.map(item => item.id === saved.id ? saved : item)
    : [saved, ...orders];
  render();
  return saved;
}

function connectRealtime() {
  realtimeSource?.close();
  realtimeSource = new EventSource('/api/events');
  realtimeSource.onopen = () => {
    refreshOrders().catch(error => {
      console.error('Shared orders could not be refreshed.', error);
    });
  };
  realtimeSource.onmessage = event => {
    let change;
    try {
      change = JSON.parse(event.data);
    } catch (error) {
      console.error('A realtime update contained invalid JSON.', error);
      return;
    }
    if (change.change === 'session-expired') {
      endSession(true);
      return;
    }
    refreshOrders().then(() => {
      if (change.change === 'created' && change.actorId !== currentUser?.id) {
        showToast(t('newOrderNotification'));
      }
    }).catch(error => {
      console.error('Shared orders could not be refreshed.', error);
      showToast(t('serverSaveError'));
    });
  };
}

async function loadCurrentSession() {
  try {
    const user = await apiRequest('/api/me');
    setAuthenticatedUser(user);
    await refreshOrders();
    connectRealtime();
  } catch (error) {
    if (error.status === 401) {
      setAuthenticatedUser(null);
      return;
    }
    $('#loginMessage').textContent = t('serviceUnavailable');
    $('#loginMessage').hidden = false;
  }
}

function renderItemInputs(items = [{ reference: '', units: '1' }]) {
  $('#orderItems').innerHTML = items.map(item => `
    <div class="item-row">
      <label><span>${t('componentReference')}</span>
        <input type="text" data-reference maxlength="160" required value="${escapeHtml(item.reference)}">
      </label>
      <label><span>${t('units')}</span>
        <input type="number" data-units min="1" step="1" inputmode="numeric" required value="${escapeHtml(item.units)}">
      </label>
      <button class="remove-line" type="button" data-remove-item aria-label="${t('removeLine')}" ${items.length === 1 ? 'disabled' : ''}>×</button>
    </div>`).join('');
  const disabled = $('#orderType').value !== 'dental';
  $$('input', $('#orderItems')).forEach(field => { field.disabled = disabled; });
  $$('[data-remove-item]', $('#orderItems')).forEach(button => {
    button.disabled = disabled || items.length === 1;
  });
}

function base64UrlToBytes(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - base64.length % 4) % 4);
  return Uint8Array.from(atob(padded), character => character.charCodeAt(0));
}

async function refreshPushButton() {
  const button = $('#pushBtn');
  if (!currentUser || !['admin', 'manager'].includes(currentUser.role)) return;
  button.disabled = true;
  if (!('serviceWorker' in navigator) || !('PushManager' in window) ||
      !('Notification' in window)) {
    button.textContent = t('pushUnsupported');
    return;
  }
  try {
    pushConfiguration = await apiRequest('/api/push/config');
    if (!pushConfiguration.enabled) {
      button.textContent = t('pushNotConfigured');
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    button.textContent = t(subscription ? 'disableNotifications' : 'enableNotifications');
    button.disabled = false;
  } catch (error) {
    console.error('Push notification configuration could not be loaded.', error);
    pushConfiguration = null;
    button.textContent = t('pushSubscribeError');
  }
}

async function persistPushSubscription(subscription) {
  const serialized = subscription.toJSON();
  await apiRequest('/api/push/subscriptions', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: subscription.endpoint,
      p256dh: serialized.keys?.p256dh,
      auth: serialized.keys?.auth,
      language
    })
  });
}

async function togglePushNotifications() {
  if (!currentUser || !['admin', 'manager'].includes(currentUser.role)) return;
  const button = $('#pushBtn');
  button.disabled = true;
  try {
    pushConfiguration = await apiRequest('/api/push/config');
    if (!pushConfiguration.enabled || !pushConfiguration.publicKey) {
      showToast(t('pushNotConfigured'));
      return;
    }
    const registration = await navigator.serviceWorker.ready;
    const existing = await registration.pushManager.getSubscription();
    if (existing) {
      await apiRequest('/api/push/subscriptions', {
        method: 'DELETE',
        body: JSON.stringify({ endpoint: existing.endpoint })
      });
      await existing.unsubscribe();
      showToast(t('pushDisabled'));
      return;
    }
    let permission = Notification.permission;
    if (permission === 'default') permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      showToast(t('pushPermissionDenied'));
      return;
    }
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: base64UrlToBytes(pushConfiguration.publicKey)
    });
    try {
      await persistPushSubscription(subscription);
    } catch (error) {
      await subscription.unsubscribe();
      throw error;
    }
    showToast(t('pushEnabled'));
  } catch (error) {
    console.error('Push notifications could not be updated.', error);
    showToast(error.message === 'push_not_configured'
      ? t('pushNotConfigured')
      : t('pushSubscribeError'));
  } finally {
    await refreshPushButton();
  }
}

function addItemInput() {
  const items = $$('.item-row', $('#orderItems')).map(row => ({
    reference: $('[data-reference]', row).value,
    units: $('[data-units]', row).value
  }));
  items.push({ reference: '', units: '1' });
  renderItemInputs(items);
}

function setFormMode(order = null) {
  const form = $('#orderForm');
  editingId = order?.id ?? null;
  const type = order?.type === 'material' ? 'material' : 'dental';
  $('#dialogEyebrow').textContent = order ? t('editDialogEyebrow') : t('dialogEyebrow');
  $('#dialogTitle').textContent = order ? t('editDialogTitle') : t('newDialogTitle');
  $('#saveOrderBtn').firstElementChild.textContent = order ? t('saveChanges') : t('saveOrder');
  form.elements.type.value = type;
  form.elements.dentist.value = order?.dentist ?? '';
  form.elements.patient.value = order?.patient ?? '';
  form.elements.brand.value = order?.brand ?? '';
  form.elements.product.value = order?.product ?? '';
  form.elements.materialReference.value = order?.reference ?? '';
  form.elements.quantity.value = String(order?.quantity ?? 1);
  form.elements.details.value = order?.details ?? '';
  pendingPhoto = type === 'material' ? order?.photo ?? '' : '';
  photoProcessing = false;
  $('#photoInput').value = '';
  updatePhotoPreview();
  updateOrderType(type);
  renderItemInputs(order?.items?.map(item => ({
    reference: item.reference,
    units: String(item.units)
  })) ?? [{ reference: '', units: '1' }]);
}

function updateOrderType(type = $('#orderType').value) {
  for (const [section, visible] of [
    [$('#dentalFields'), type === 'dental'],
    [$('#materialFields'), type === 'material']
  ]) {
    section.hidden = !visible;
    $$('input, textarea, select, button', section).forEach(field => {
      field.disabled = !visible;
    });
  }
}

function updatePhotoPreview() {
  const preview = $('#photoPreview');
  const block = $('#photoPreviewBlock');
  block.hidden = !pendingPhoto;
  if (pendingPhoto) {
    preview.src = pendingPhoto;
    $('#photoPreviewOpen').disabled = false;
  } else {
    preview.removeAttribute('src');
    $('#photoPreviewOpen').disabled = true;
  }
}

function updatePhotoViewerZoom() {
  const image = $('#photoViewerImage');
  const stage = $('#photoViewerStage');
  if (!image.naturalWidth || !image.naturalHeight || !stage.clientWidth || !stage.clientHeight) return;
  const fitScale = Math.min(
    stage.clientWidth / image.naturalWidth,
    stage.clientHeight / image.naturalHeight,
    1
  );
  image.style.width = `${Math.round(image.naturalWidth * fitScale * photoZoom)}px`;
  image.style.height = `${Math.round(image.naturalHeight * fitScale * photoZoom)}px`;
  $('#photoZoomLevel').textContent = `${Math.round(photoZoom * 100)}%`;
}

function openPhotoViewer(source) {
  const viewer = $('#photoViewer');
  const image = $('#photoViewerImage');
  photoZoom = 1;
  image.alt = t('productPhoto');
  image.src = source;
  viewer.showModal();
  requestAnimationFrame(updatePhotoViewerZoom);
}

async function compressPhoto(file) {
  let image;
  if ('createImageBitmap' in window) {
    try {
      image = await createImageBitmap(file);
    } catch {
      image = null;
    }
  }
  if (!image) {
    image = await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const element = new Image();
      element.onload = () => {
        URL.revokeObjectURL(url);
        resolve(element);
      };
      element.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(t('imageReadError')));
      };
      element.src = url;
    });
  }
  try {
    const imageWidth = image.width || image.naturalWidth;
    const imageHeight = image.height || image.naturalHeight;
    if (!imageWidth || !imageHeight) throw new Error(t('imageReadError'));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error(t('imageReadError'));
    let maxDimension = Math.min(Math.max(imageWidth, imageHeight), 1920);
    let quality = 0.88;
    for (let attempt = 0; attempt < 20; attempt++) {
      const scale = Math.min(1, maxDimension / Math.max(imageWidth, imageHeight));
      canvas.width = Math.max(1, Math.round(imageWidth * scale));
      canvas.height = Math.max(1, Math.round(imageHeight * scale));
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL('image/jpeg', quality);
      if (photo.length <= MAX_PHOTO_DATA_LENGTH) return photo;
      if (quality > 0.64) {
        quality -= 0.08;
      } else {
        maxDimension = Math.floor(maxDimension * 0.85);
        quality = 0.84;
      }
    }
    throw new Error(t('imageTooLarge'));
  } finally {
    if (typeof image.close === 'function') image.close();
  }
}

function isAppInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function updateInstallButtons() {
  const installed = isAppInstalled();
  $$('[data-install-app]').forEach(button => {
    button.disabled = installed;
    button.textContent = t(installed ? 'appInstalled' : 'installApp');
  });
}

async function installApp() {
  if (!deferredInstallPrompt) {
    $('#installHelpDialog').showModal();
    return;
  }
  const prompt = deferredInstallPrompt;
  deferredInstallPrompt = null;
  try {
    await prompt.prompt();
    await prompt.userChoice;
  } catch (error) {
    console.error('The app installation prompt could not be opened.', error);
    $('#installHelpDialog').showModal();
  }
}

function closeDialog() {
  $('#orderDialog').close();
  setFormMode();
}

function orderMatchesSearch(order, query) {
  if (!query) return true;
  const searchable = [
    order.dentist, order.patient, order.brand, order.product,
    order.reference, order.details,
    ...(Array.isArray(order.items) ? order.items.map(item => item.reference) : [])
  ].join(' ').toLocaleLowerCase(language);
  return searchable.includes(query);
}

function renderOrderCard(order) {
  const isMaterial = order.type === 'material';
  const card = document.createElement('article');
  card.className = `order-card${order.urgent && !order.completed ? ' is-urgent' : ''}`;

  const main = document.createElement('div');
  main.className = 'order-main';
  const topline = document.createElement('div');
  topline.className = 'order-topline';
  const title = document.createElement('h3');
  title.textContent = isMaterial ? order.product : order.patient;
  const kind = document.createElement('span');
  kind.className = 'order-kind';
  kind.textContent = t(isMaterial ? 'typeMaterial' : 'typeDental');
  const status = document.createElement('span');
  status.className = `order-status${order.completed ? ' completed' : ''}`;
  status.textContent = order.completed
    ? t(isMaterial ? 'statusPurchased' : 'statusDentalDone')
    : t('statusPending');
  topline.append(title, kind, status);
  if (order.urgent && !order.completed) {
    const urgentBadge = document.createElement('span');
    urgentBadge.className = 'order-urgent';
    urgentBadge.setAttribute('aria-label', t('urgentLabel'));
    urgentBadge.textContent = `! ${t('urgentLabel')}`;
    topline.append(urgentBadge);
  }

  const details = document.createElement('p');
  details.className = 'order-subtitle';
  if (isMaterial) {
    details.textContent = order.reference
      ? `${t('csvReference')}: ${order.reference}`
      : t('typeMaterial');
    if (order.details) details.append(document.createTextNode(` · ${order.details}`));
  } else {
    details.innerHTML = `<strong>${t('dentist')}:</strong> ${escapeHtml(order.dentist)} <span aria-hidden="true">·</span> <strong>${t('implantBrand')}:</strong> ${escapeHtml(order.brand)}`;
  }
  main.append(topline, details);

  if (isMaterial && order.photo) {
    const photoButton = document.createElement('button');
    photoButton.type = 'button';
    photoButton.className = 'product-photo-button';
    photoButton.setAttribute('aria-label', t('openProductPhoto'));
    const photo = document.createElement('img');
    photo.className = 'product-photo';
    photo.src = order.photo;
    photo.alt = t('productPhoto');
    photoButton.append(photo);
    main.append(photoButton);
  }

  const componentList = document.createElement('ul');
  componentList.className = 'component-list';
  const lines = isMaterial
    ? [{ reference: order.reference || order.product, units: order.quantity }]
    : order.items;
  for (const item of lines) {
    const line = document.createElement('li');
    line.textContent = item.reference;
    const quantity = document.createElement('b');
    quantity.textContent = `× ${item.units}`;
    line.append(quantity);
    componentList.append(line);
  }
  main.append(componentList);

  const side = document.createElement('div');
  side.className = 'order-side';
  if (order.completed) {
    if (currentUser?.role === 'admin' || currentUser?.role === 'manager') {
      const dateLabel = document.createElement('label');
      dateLabel.className = 'order-date-field';
      dateLabel.append(document.createTextNode(t(isMaterial ? 'purchasedAt' : 'completedAt')));
      const dateInput = document.createElement('input');
      dateInput.type = 'date';
      dateInput.required = true;
      dateInput.value = order.completedAt;
      dateInput.dataset.completionDate = order.id;
      dateInput.setAttribute('aria-label', t(isMaterial ? 'purchasedAt' : 'completedAt'));
      dateLabel.append(dateInput);
      side.append(dateLabel);
    } else {
      const completionDate = document.createElement('span');
      completionDate.className = 'order-date';
      completionDate.textContent = `${t(isMaterial ? 'purchasedAt' : 'completedAt')} ${formatDate(order.completedAt)}`;
      side.append(completionDate);
    }
  } else {
    const created = document.createElement('span');
    created.className = 'order-date';
    created.textContent = t('registeredAt', { date: formatDate(order.createdAt) });
    side.append(created);
  }

  const actions = document.createElement('div');
  actions.className = 'order-actions';
  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'action-button';
  edit.dataset.editOrder = order.id;
  edit.textContent = t('edit');
  const urgent = document.createElement('button');
  urgent.type = 'button';
  urgent.className = `action-button${order.urgent ? ' urgent-action' : ''}`;
  urgent.dataset.toggleUrgent = order.id;
  urgent.setAttribute('aria-pressed', String(Boolean(order.urgent)));
  urgent.textContent = order.urgent ? t('removeUrgency') : `! ${t('markUrgent')}`;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = `action-button${order.completed ? '' : ' complete-action'}`;
  toggle.dataset.toggleOrder = order.id;
  toggle.textContent = order.completed ? t('reopen') :
    t(isMaterial ? 'markPurchased' : 'markDone');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'action-button delete-action';
  remove.dataset.deleteOrder = order.id;
  remove.textContent = t('delete');
  actions.append(edit);
  if (!order.completed) actions.append(urgent);
  if (currentUser?.role === 'admin' || currentUser?.role === 'manager') {
    actions.append(toggle);
  }
  if (currentUser?.role === 'admin') actions.append(remove);
  side.append(actions);

  card.append(main, side);
  return card;
}

function render() {
  const query = $('#searchInput').value.trim().toLocaleLowerCase(language);
  const visibleOrders = [...orders]
    .filter(order => activeFilter === 'all' ||
      (activeFilter === 'material' ? order.type === 'material' :
        activeFilter === 'completed' ? order.completed : !order.completed))
    .filter(order => orderMatchesSearch(order, query))
    .sort((a, b) => Number(a.completed) - Number(b.completed) ||
      Number(Boolean(b.urgent)) - Number(Boolean(a.urgent)) ||
      b.createdAt.localeCompare(a.createdAt));

  $('#pendingCount').textContent = String(orders.filter(order => !order.completed).length);
  $('#completedCount').textContent = String(orders.filter(order => order.completed).length);
  $('#totalCount').textContent = String(orders.length);

  const host = $('#ordersList');
  host.replaceChildren();
  if (visibleOrders.length) {
    host.className = 'orders-list';
    visibleOrders.forEach(order => host.append(renderOrderCard(order)));
    return;
  }

  host.className = 'orders-list empty-state';
  const content = document.createElement('div');
  const icon = document.createElement('span');
  icon.className = 'empty-illustration';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '✳';
  const heading = document.createElement('h3');
  heading.textContent = query || activeFilter !== 'all' ? t('noResultsTitle') : t('emptyTitle');
  const description = document.createElement('p');
  description.textContent = query || activeFilter !== 'all'
    ? t('noResultsDescription')
    : t('emptyDescription');
  content.append(icon, heading, description);
  if (!query && activeFilter === 'all') {
    const button = document.createElement('button');
    button.className = 'primary-button';
    button.type = 'button';
    button.dataset.openOrder = 'true';
    button.textContent = t('firstOrder');
    content.append(button);
  }
  host.append(content);
}

function escapeCsv(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  const rows = [[t('csvDate'), t('csvType'), t('csvDentist'), t('csvPatient'),
    t('csvImplant'), t('csvProduct'), t('csvReference'), t('csvQuantity'),
    t('csvStatus'), t('csvUrgent'), t('csvCompletionDate')]];
  for (const order of orders) {
    const isMaterial = order.type === 'material';
    const lines = isMaterial ? [{
      reference: order.reference || order.product,
      units: order.quantity
    }] : order.items;
    for (const item of lines) {
      rows.push([
        order.createdAt,
        t(isMaterial ? 'typeMaterial' : 'typeDental'),
        order.dentist ?? '',
        order.patient ?? '',
        order.brand ?? '',
        order.product ?? '',
        item.reference,
        item.units,
        order.completed
          ? t(isMaterial ? 'statusPurchased' : 'statusDentalDone')
          : t('statusPending'),
        order.urgent ? t('urgentLabel') : '',
        order.completedAt
      ]);
    }
  }
  const csv = rows.map(row => row.map(escapeCsv).join(';')).join('\r\n');
  downloadFile('adent-orders.csv', `\ufeff${csv}`, 'text/csv;charset=utf-8');
}

function exportBackup() {
  downloadFile('adent-orders-backup.json', JSON.stringify({
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    language,
    orders
  }, null, 2), 'application/json');
}

async function restoreBackup(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    if (!backup || backup.version !== BACKUP_VERSION ||
        !Array.isArray(backup.orders) || !backup.orders.every(isValidOrder)) {
      throw new Error(t('invalidBackup'));
    }
    if (orders.length && !window.confirm(t('confirmRestore'))) {
      return;
    }
    const restoredOrders = backup.orders.map(order => ({
      type: 'dental',
      photo: '',
      ...order
    }));
    await apiRequest('/api/orders/restore', {
      method: 'POST',
      body: JSON.stringify({ version: BACKUP_VERSION, orders: restoredOrders })
    });
    await refreshOrders();
    if (Object.prototype.hasOwnProperty.call(translations, backup.language)) {
      setLanguage(backup.language, false);
    }
    showToast(t('backupRestored'));
  } catch (error) {
    console.error('No se pudo restaurar la copia de pedidos.', error);
    showToast(error.message === t('invalidBackup')
      ? t('invalidBackup')
      : error.status === 403 ? t('permissionDenied') : t('restoreFailed'));
  } finally {
    event.target.value = '';
  }
}

function setLanguage(nextLanguage, notify = true) {
  if (!Object.prototype.hasOwnProperty.call(translations, nextLanguage)) return;
  language = nextLanguage;
  let saved = true;
  try {
    localStorage.setItem(LANGUAGE_KEY, language);
  } catch (error) {
    saved = false;
    console.error('The interface language could not be saved.', error);
  }
  applyTranslations();
  if (currentUser && ['admin', 'manager'].includes(currentUser.role) &&
      pushConfiguration?.enabled && 'serviceWorker' in navigator) {
    navigator.serviceWorker.ready
      .then(registration => registration.pushManager.getSubscription())
      .then(subscription => subscription && persistPushSubscription(subscription))
      .catch(error => console.error('The push notification language could not be updated.', error));
  }
  if ($('#orderDialog').open) {
    $('#dialogEyebrow').textContent = editingId ? t('editDialogEyebrow') : t('dialogEyebrow');
    $('#dialogTitle').textContent = editingId ? t('editDialogTitle') : t('newDialogTitle');
    $('#saveOrderBtn').firstElementChild.textContent = editingId ? t('saveChanges') : t('saveOrder');
    const items = $$('.item-row', $('#orderItems')).map(row => ({
      reference: $('[data-reference]', row).value,
      units: $('[data-units]', row).value
    }));
    renderItemInputs(items.length ? items : [{ reference: '', units: '1' }]);
  }
  render();
  if (notify) showToast(saved ? t('languageSaved') : t('languageStorageError'));
}

function renderUsers(users) {
  const host = $('#usersList');
  host.replaceChildren();
  if (!users.length) {
    const empty = document.createElement('p');
    empty.className = 'users-list-status';
    empty.textContent = t('noUsers');
    host.append(empty);
    return;
  }

  users.forEach(user => {
    const row = document.createElement('div');
    row.className = 'user-row';
    const identity = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = user.displayName;
    const email = document.createElement('small');
    email.textContent = user.email;
    identity.append(name, email);
    const role = document.createElement('small');
    role.textContent = t(user.role === 'admin' ? 'manageUsers' :
      user.role === 'manager' ? 'managerRole' : 'staffRole');
    row.append(identity, role);
    if (user.role !== 'admin') {
      const toggle = document.createElement('button');
      toggle.className = 'quiet-button';
      toggle.type = 'button';
      toggle.dataset.userId = user.id;
      toggle.dataset.active = String(user.active);
      toggle.textContent = t(user.active ? 'deactivateUser' : 'reactivateUser');
      row.append(toggle);
    }
    host.append(row);
  });
}

async function refreshUsers() {
  const host = $('#usersList');
  const status = document.createElement('p');
  status.className = 'users-list-status';
  status.textContent = t('loadingUsers');
  host.replaceChildren(status);
  try {
    renderUsers(await apiRequest('/api/users'));
  } catch (error) {
    console.error('Laboratory accounts could not be loaded.', error);
    status.textContent = t('usersLoadError');
    host.replaceChildren(status);
  }
}

$('#usersList').addEventListener('click', async event => {
  const button = event.target.closest('button[data-user-id]');
  if (!button) return;
  const active = button.dataset.active === 'true';
  if (active && !window.confirm(t('confirmDeactivateUser'))) return;

  button.disabled = true;
  try {
    await apiRequest(`/api/users/${encodeURIComponent(button.dataset.userId)}/active`, {
      method: 'PUT',
      body: JSON.stringify({ active: !active })
    });
    showToast(t(active ? 'userDeactivated' : 'userReactivated'));
    await refreshUsers();
  } catch (error) {
    showToast(error.status === 403 ? t('permissionDenied') : t('userStatusError'));
  } finally {
    button.disabled = false;
  }
});

$('#newOrderBtn').addEventListener('click', () => {
  setFormMode();
  $('#orderDialog').showModal();
  $('#orderForm').elements.dentist.focus();
});

$('#orderType').addEventListener('change', event => updateOrderType(event.target.value));

$('#ordersList').addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.openOrder) {
    $('#newOrderBtn').click();
    return;
  }
  if (button.dataset.editOrder) {
    const order = orders.find(item => item.id === button.dataset.editOrder);
    if (!order) return;
    setFormMode(order);
    $('#orderDialog').showModal();
    $('#orderForm').elements[order.type === 'material' ? 'product' : 'dentist'].focus();
    return;
  }
  if (button.dataset.toggleOrder) {
    const order = orders.find(item => item.id === button.dataset.toggleOrder);
    if (!order) return;
    const completed = !order.completed;
    const updatedOrder = { ...order, completed, completedAt: completed ? localDate() : '' };
    try {
      await saveOrder(updatedOrder, true);
      showToast(completed
        ? t(order.type === 'material' ? 'materialPurchased' : 'dentalCompleted')
        : t('reopened'));
    } catch (error) {
      showToast(apiErrorMessage(error));
    }
    return;
  }
  if (button.dataset.toggleUrgent) {
    const order = orders.find(item => item.id === button.dataset.toggleUrgent);
    if (!order) return;
    try {
      await saveOrder({ ...order, urgent: !order.urgent }, true);
    } catch (error) {
      showToast(apiErrorMessage(error));
    }
    return;
  }
  if (button.dataset.deleteOrder) {
    if (!window.confirm(t('confirmDelete'))) return;
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(button.dataset.deleteOrder)}`, { method: 'DELETE' });
      orders = orders.filter(item => item.id !== button.dataset.deleteOrder);
      render();
      showToast(t('deleted'));
    } catch (error) {
      showToast(error.status === 403 ? t('permissionDenied') : apiErrorMessage(error));
    }
  }
});

$('#orderItems').addEventListener('click', event => {
  const button = event.target.closest('[data-remove-item]');
  if (!button) return;
  const rows = $$('.item-row', $('#orderItems'));
  if (rows.length === 1) return;
  const current = rows.filter(row => row !== button.closest('.item-row')).map(row => ({
    reference: $('[data-reference]', row).value,
    units: $('[data-units]', row).value
  }));
  renderItemInputs(current);
});

$('#orderItems').addEventListener('input', () => {
  const removeButtons = $$('[data-remove-item]', $('#orderItems'));
  removeButtons.forEach(button => { button.disabled = removeButtons.length === 1; });
});

$('#addItemBtn').addEventListener('click', addItemInput);
$('#closeDialogBtn').addEventListener('click', closeDialog);
$('#cancelDialogBtn').addEventListener('click', closeDialog);
$('#removePhotoBtn').addEventListener('click', () => {
  pendingPhoto = '';
  updatePhotoPreview();
});
$('#photoPreviewOpen').addEventListener('click', () => {
  if (pendingPhoto) openPhotoViewer(pendingPhoto);
});
$('#ordersList').addEventListener('click', event => {
  const button = event.target.closest('.product-photo-button');
  if (button) openPhotoViewer($('img', button).src);
});
$('#orderDialog').addEventListener('click', event => {
  if (event.target === $('#orderDialog')) closeDialog();
});
$('#photoViewerImage').addEventListener('load', updatePhotoViewerZoom);
$('#photoZoomIn').addEventListener('click', () => {
  photoZoom = Math.min(4, photoZoom * 1.25);
  updatePhotoViewerZoom();
});
$('#photoZoomOut').addEventListener('click', () => {
  photoZoom = Math.max(1, photoZoom / 1.25);
  updatePhotoViewerZoom();
});
$('#photoZoomFit').addEventListener('click', () => {
  photoZoom = 1;
  updatePhotoViewerZoom();
});
$('#closePhotoViewer').addEventListener('click', () => $('#photoViewer').close());
$('#photoViewer').addEventListener('click', event => {
  if (event.target === $('#photoViewer')) $('#photoViewer').close();
});
$('#photoViewer').addEventListener('close', () => {
  const image = $('#photoViewerImage');
  image.removeAttribute('src');
  image.style.removeProperty('width');
  image.style.removeProperty('height');
});
window.addEventListener('resize', () => {
  if ($('#photoViewer').open) updatePhotoViewerZoom();
});
$('#closeInstallHelp').addEventListener('click', () => $('#installHelpDialog').close());
$('#installHelpDialog').addEventListener('click', event => {
  if (event.target === $('#installHelpDialog')) $('#installHelpDialog').close();
});
$$('[data-install-app]').forEach(button => button.addEventListener('click', installApp));
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButtons();
});

$('#photoInput').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (file.type && !file.type.startsWith('image/')) {
    showToast(t('imageUnsupported'));
    event.target.value = '';
    return;
  }
  if (file.size > MAX_PHOTO_FILE_SIZE) {
    showToast(t('imageTooLarge'));
    event.target.value = '';
    return;
  }
  photoProcessing = true;
  $('#saveOrderBtn').disabled = true;
  try {
    pendingPhoto = await compressPhoto(file);
    updatePhotoPreview();
    showToast(t('photoAdded'));
  } catch (error) {
    console.error('The product photo could not be processed.', error);
    showToast(error.message === t('imageTooLarge') ? t('imageTooLarge') : t('imageReadError'));
  } finally {
    photoProcessing = false;
    $('#saveOrderBtn').disabled = false;
    event.target.value = '';
  }
});

$('#orderForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (photoProcessing) return;
  const form = event.currentTarget;
  const type = form.elements.type.value;
  const wasEditing = Boolean(editingId);
  const existing = wasEditing ? orders.find(item => item.id === editingId) : null;
  if (wasEditing && !existing) return;
  let fields;
  if (type === 'material') {
    const quantity = Number(form.elements.quantity.value);
    const product = form.elements.product.value.trim();
    if (!product || !Number.isInteger(quantity) || quantity < 1) {
      showToast(t('requiredMaterial'));
      return;
    }
    fields = {
      type,
      product,
      reference: form.elements.materialReference.value.trim(),
      quantity,
      details: form.elements.details.value.trim(),
      photo: pendingPhoto
    };
  } else {
    const dentist = form.elements.dentist.value.trim();
    const patient = form.elements.patient.value.trim();
    const brand = form.elements.brand.value.trim();
    const items = $$('.item-row', $('#orderItems')).map(row => ({
      reference: $('[data-reference]', row).value.trim(),
      units: Number($('[data-units]', row).value)
    }));
    if (!dentist || !patient || !brand ||
        !items.length || items.some(item => !item.reference ||
          !Number.isInteger(item.units) || item.units < 1)) {
      showToast(t('requiredDental'));
      return;
    }
    fields = { type: 'dental', dentist, patient, brand, items };
  }

  const order = {
    id: existing?.id ?? makeId(),
    createdAt: existing?.createdAt ?? localDate(),
    completed: existing?.completed ?? false,
    completedAt: existing?.completedAt ?? '',
    urgent: existing?.urgent ?? false,
    updatedAt: existing?.updatedAt,
    ...fields
  };
  const saveButton = $('#saveOrderBtn');
  saveButton.disabled = true;
  try {
    await saveOrder(order, wasEditing);
    $('#orderDialog').close();
    setFormMode();
    showToast(t(wasEditing ? 'changesSaved' : 'saved'));
  } catch (error) {
    showToast(error.status === 403 ? t('permissionDenied') : apiErrorMessage(error));
  } finally {
    saveButton.disabled = false;
  }
});

$('#ordersList').addEventListener('change', async event => {
  if (!event.target.matches('[data-completion-date]')) return;
  const order = orders.find(item => item.id === event.target.dataset.completionDate);
  if (!order || !order.completed) return;
  if (!event.target.value) {
    render();
    return;
  }
  try {
    await saveOrder({ ...order, completedAt: event.target.value }, true);
  } catch (error) {
    showToast(error.status === 403 ? t('permissionDenied') : apiErrorMessage(error));
  }
});

$$('.filter-tab').forEach(button => {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    $$('.filter-tab').forEach(tab => tab.classList.toggle('active', tab === button));
    render();
  });
});

$('#searchInput').addEventListener('input', render);
$('#languageSelect').addEventListener('change', event => setLanguage(event.target.value));
$('#loginLanguageSelect').addEventListener('change', event => setLanguage(event.target.value, false));
$('#exportCsvBtn').addEventListener('click', exportCsv);
$('#backupBtn').addEventListener('click', exportBackup);
$('#restoreBtn').addEventListener('click', () => $('#restoreInput').click());
$('#restoreInput').addEventListener('change', restoreBackup);
$('#loginForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('#loginButton');
  const message = $('#loginMessage');
  button.disabled = true;
  message.hidden = true;
  try {
    const user = await apiRequest('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        email: form.elements.email.value,
        password: form.elements.password.value
      })
    });
    const savedOrders = await apiRequest('/api/orders');
    if (!Array.isArray(savedOrders) || !savedOrders.every(isValidOrder)) {
      throw new ApiError(502, 'invalid_orders_response');
    }
    orders = savedOrders;
    setAuthenticatedUser(user);
    render();
    connectRealtime();
    form.reset();
  } catch (error) {
    setAuthenticatedUser(null);
    message.textContent = error.status === 401
      ? t('loginError')
      : error.status === 429 ? t('loginThrottled') : t('serviceUnavailable');
    message.hidden = false;
  } finally {
    button.disabled = false;
  }
});
$('#logoutBtn').addEventListener('click', async () => {
  try {
    await apiRequest('/api/logout', { method: 'POST' });
    endSession();
  } catch (error) {
    console.error('The laboratory session could not be closed on the server.', error);
    showToast(t('serverSaveError'));
  }
});
$('#usersBtn').addEventListener('click', () => {
  $('#usersDialog').showModal();
  refreshUsers();
});
$('#closeUsersBtn').addEventListener('click', () => $('#usersDialog').close());
$('#cancelUsersBtn').addEventListener('click', () => $('#usersDialog').close());
$('#usersDialog').addEventListener('click', event => {
  if (event.target === $('#usersDialog')) $('#usersDialog').close();
});
$('#userForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('#createUserBtn');
  button.disabled = true;
  try {
    await apiRequest('/api/users', {
      method: 'POST',
      body: JSON.stringify({
        displayName: form.elements.displayName.value,
        email: form.elements.email.value,
        role: form.elements.role.value,
        password: form.elements.password.value
      })
    });
    form.reset();
    showToast(t('userCreated'));
    await refreshUsers();
  } catch (error) {
    showToast(error.message === 'email_already_exists'
      ? t('emailAlreadyExists')
      : error.message === 'invalid_user'
        ? t('invalidUser')
        : error.status === 403 ? t('permissionDenied') : t('userCreateError'));
  } finally {
    button.disabled = false;
  }
});
$('#changePasswordBtn').addEventListener('click', () => {
  $('#passwordForm').reset();
  $('#passwordMessage').hidden = true;
  $('#passwordDialog').showModal();
});
$('#closePasswordBtn').addEventListener('click', () => $('#passwordDialog').close());
$('#cancelPasswordBtn').addEventListener('click', () => $('#passwordDialog').close());
$('#passwordDialog').addEventListener('click', event => {
  if (event.target === $('#passwordDialog')) $('#passwordDialog').close();
});
$('#passwordForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const message = $('#passwordMessage');
  if (form.elements.newPassword.value !== form.elements.confirmPassword.value) {
    message.textContent = t('passwordMismatch');
    message.hidden = false;
    return;
  }

  const button = $('#savePasswordBtn');
  button.disabled = true;
  message.hidden = true;
  try {
    await apiRequest('/api/password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword: form.elements.currentPassword.value,
        newPassword: form.elements.newPassword.value
      })
    });
    $('#passwordDialog').close();
    form.reset();
    showToast(t('passwordChanged'));
  } catch (error) {
    message.textContent = error.message === 'incorrect_password'
      ? t('incorrectPassword')
      : error.message === 'invalid_new_password'
        ? t('invalidNewPassword')
        : error.status === 403 ? t('permissionDenied') : t('serverSaveError');
    message.hidden = false;
  } finally {
    button.disabled = false;
  }
});

window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#orderDialog').open) closeDialog();
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(registration => registration.update())
      .catch(error => {
        console.error('No se pudo registrar o actualizar el modo sin conexión.', error);
      });
  });
}

$('#pushBtn').addEventListener('click', togglePushNotifications);
updateInstallButtons();
applyTranslations();
renderItemInputs();
updateOrderType();
render();
loadCurrentSession();
