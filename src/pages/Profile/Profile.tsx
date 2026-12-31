import './Profile.css';
import '../../components/LoginForm/loginForm.css';
import '../../assets/icons/icons.css';
import { useContext, useRef, useState } from 'react';
import { AppContext } from '../../contexts';
import { Box, Button, CropperModal, FormLine, PasswordCriteria, PseudoField } from '../../components';
import { usePseudoField } from '../../hooks/usePseudoField';
import { fetchUpdateUser } from '../../services/users.service';
import type { IUserResponse } from '../../interfaces/IUserResponse';
import { toAvatarFile } from '../../utils/avatarFile';
import { validatePassword } from '../../utils/validation';

export function Profile() {
  const appContext = useContext(AppContext);
  const [croppedImage, setCroppedImage] = useState<string>('');
  const [isCropperOpen, setIsCropperOpen] = useState<boolean>(false);
  const [isPasswordChangeOpen, setIsPasswordChangeOpen] = useState<boolean>(false);
  const formRef = useRef(null);
  const user = appContext.appState.user;

  const pseudoField = usePseudoField(user?.pseudo);

  // Password
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordTouched, setNewPasswordTouched] = useState(false);
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');

  const newPasswordRulesValid = Object.values(validatePassword(newPassword)).every(Boolean);
  const newPasswordConfirmValid = newPassword === newPasswordConfirm && newPasswordConfirm.length > 0;

  const passwordSectionValid = !isPasswordChangeOpen
    || newPassword.length === 0
    || (newPasswordRulesValid && newPasswordConfirmValid);
  const formValid = pseudoField.isValid && passwordSectionValid;

  const handleSubmit = async (formData: FormData) => {
    if (!isPasswordChangeOpen) {
      formData.delete('oldPassword');
      formData.delete('newPassword');
      formData.delete('newPasswordConfirm');
    }

    if (croppedImage) {
      formData.set('avatar', await toAvatarFile(croppedImage));
    }

    try {
      const response: IUserResponse = await fetchUpdateUser(formData);
      appContext.setAppState((prev) => ({
        ...prev,
        user: { ...prev.user!, pseudo: response.pseudo, avatarUrl: null },
      }));
      appContext.setAppState((prev) => ({
        ...prev,
        user: { ...prev.user!, avatarUrl: response.avatarUrl },
      }));
      setCroppedImage('');
      setNewPassword('');
      setNewPasswordTouched(false);
      setNewPasswordConfirm('');
      pseudoField.reset();
    } catch {
      // server error — out of scope for this story
    }
  };

  return (
    <>
      <CropperModal
        setImage={setCroppedImage}
        croppedImage={croppedImage}
        showModal={isCropperOpen}
        setShowModal={setIsCropperOpen}
      />
      <div className="profile-page">
        <h1>profil</h1>
        <Box>
          <form ref={formRef} action={handleSubmit} className={isPasswordChangeOpen ? 'expanded' : ''} noValidate>
            <PseudoField field={pseudoField} />
            <label htmlFor="changePassword">Changement de mot de passe ?</label>
            <input
              type="checkbox"
              id="changePassword"
              className="changePassword"
              onChange={(e) => setIsPasswordChangeOpen(e.target.checked)}
            />
            <div className="expandable">
              <div>
                <div className="field-wrapper">
                  <FormLine name="oldPassword" inputType="password" label="Mot de passe actuel" required={isPasswordChangeOpen} />
                </div>
                <div className={newPasswordTouched && !newPasswordRulesValid ? 'field-wrapper field-error' : 'field-wrapper'}>
                  <FormLine
                    name="newPassword"
                    inputType="password"
                    label="Nouveau mot de passe"
                    required={isPasswordChangeOpen}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    onBlur={() => setNewPasswordTouched(true)}
                  />
                </div>
                <PasswordCriteria
                  password={newPassword}
                  touched={newPasswordTouched}
                  open={isPasswordChangeOpen && newPassword.length > 0}
                />
                <div className="field-wrapper">
                  <FormLine
                    name="newPasswordConfirm"
                    inputType="password"
                    label="Confirmez"
                    required={isPasswordChangeOpen}
                    value={newPasswordConfirm}
                    onChange={(e) => setNewPasswordConfirm(e.target.value)}
                  />
                </div>
                <div className={`collapsible${isPasswordChangeOpen && newPasswordConfirm.length > 0 ? ' collapsible--open' : ''}`}>
                  <div className={`pseudo-status pseudo-status--${newPasswordConfirmValid ? 'available' : 'taken'}`}>
                    {newPasswordConfirmValid ? '✓ Les mots de passe correspondent' : '✗ Les mots de passe ne correspondent pas'}
                  </div>
                </div>
              </div>
            </div>
            <div>
              <Button label="avatar" callback={() => setIsCropperOpen(true)} />
              <div className="avatar-preview">
                {user?.avatarUrl && (
                  <img className="actualAvatar" alt="actual avatar" src={`${import.meta.env.VITE_BACKEND_URL}/assets/user_avatars/${user?.avatarUrl}`} />
                )}
                {user?.avatarUrl && croppedImage && (
                  <span className="avatarChange">{"=>"}</span>
                )}
                {croppedImage && (
                  <img className="newAvatar" alt="new avatar" src={croppedImage} />
                )}
              </div>
            </div>
            <Button type="submit" label="Valider" disabled={!formValid} />
          </form>
        </Box>
      </div>
    </>
  );
}
